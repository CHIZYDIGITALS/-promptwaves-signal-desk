import { BadRequestException, ConflictException, Injectable, Inject } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  CreatePaperTradeRequest,
  PaperPortfolio,
  PaperTradeResult,
  PortfolioPosition,
  StressTestRequest,
  StressTestResult,
} from '../../../shared/types/research';
import { MarketService } from '../market/market.service';
import { CreatePaperTradeSchema, StressTestSchema } from './portfolio.schemas';

const STARTING_CASH = 1_000_000;
const LIMITS = { maxPositionWeight: 0.2, maxSectorWeight: 0.4, maxDrawdown: 0.2 };

interface HeldPosition {
  symbol: string;
  companyName: string;
  sector: string;
  quantity: number;
  averageCost: number;
}

@Injectable()
export class PortfolioService {
  private cash = STARTING_CASH;
  private peakValue = STARTING_CASH;
  private readonly positions = new Map<string, HeldPosition>();

  constructor(@Inject(MarketService) private readonly market: MarketService) {}

  async getPortfolio(): Promise<PaperPortfolio> {
    const holdings = await Promise.all([...this.positions.values()].map(async (position) => {
      const quote = await this.market.getQuote(position.symbol, '1d', '5m');
      const marketValue = quote.price * position.quantity;
      const unrealisedPnl = (quote.price - position.averageCost) * position.quantity;
      return {
        position: {
          ...position,
          lastPrice: quote.price,
          marketValue,
          unrealisedPnl,
          weight: 0,
        } satisfies PortfolioPosition,
        previousClose: quote.previousClose,
      };
    }));

    const marketValue = holdings.reduce((sum, item) => sum + item.position.marketValue, 0);
    const totalValue = this.cash + marketValue;
    if (totalValue > this.peakValue) this.peakValue = totalValue;
    const drawdown = this.peakValue === 0 ? 0 : Math.max(0, (this.peakValue - totalValue) / this.peakValue);
    const dailyPnl = holdings.reduce(
      (sum, item) => sum + (item.position.lastPrice - item.previousClose) * item.position.quantity,
      0,
    );
    const positions = holdings.map(({ position }) => ({
      ...position,
      weight: totalValue === 0 ? 0 : position.marketValue / totalValue,
    }));
    const sectorValues: Record<string, number> = {};
    for (const position of positions) sectorValues[position.sector] = (sectorValues[position.sector] ?? 0) + position.marketValue;
    const sectorWeights = Object.fromEntries(Object.entries(sectorValues).map(([sector, value]) => [sector, totalValue ? value / totalValue : 0]));
    const riskStatus = drawdown >= LIMITS.maxDrawdown
      ? 'limit_breached'
      : positions.some((position) => position.weight >= LIMITS.maxPositionWeight)
        || Object.values(sectorWeights).some((weight) => weight >= LIMITS.maxSectorWeight)
        ? 'warning'
        : 'within_limits';

    return {
      currency: 'INR',
      startingCash: STARTING_CASH,
      cash: this.cash,
      marketValue,
      totalValue,
      dailyPnl,
      drawdown,
      limits: LIMITS,
      positions,
      sectorWeights,
      riskStatus,
    };
  }

  async trade(input: unknown): Promise<PaperTradeResult> {
    const parsed = CreatePaperTradeSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues.map((issue) => issue.message));
    const request: CreatePaperTradeRequest = parsed.data;
    const symbol = request.symbol.toUpperCase().replace(/\.NS$/, '');
    const quote = await this.market.getQuote(symbol, '1d', '5m');
    const price = quote.price;
    const position = this.positions.get(symbol);
    const snapshot = await this.getPortfolio();

    if (request.side === 'buy') {
      if (snapshot.drawdown >= LIMITS.maxDrawdown) throw new ConflictException('Buying is disabled because the portfolio drawdown limit has been reached.');
      const total = price * request.quantity;
      if (total > this.cash) throw new ConflictException('Insufficient paper cash for this trade.');
      const nextPositionValue = (position?.quantity ?? 0) * price + total;
      if (nextPositionValue / snapshot.totalValue > LIMITS.maxPositionWeight) {
        throw new ConflictException('Trade exceeds the 20% single-position limit.');
      }
      const sector = sectorFor(symbol);
      const existingSectorValue = snapshot.positions
        .filter((item) => item.sector === sector)
        .reduce((sum, item) => sum + item.marketValue, 0);
      if ((existingSectorValue + total) / snapshot.totalValue > LIMITS.maxSectorWeight) {
        throw new ConflictException('Trade exceeds the 40% sector limit.');
      }
      this.cash -= total;
      const oldQuantity = position?.quantity ?? 0;
      const averageCost = ((position?.averageCost ?? 0) * oldQuantity + total) / (oldQuantity + request.quantity);
      this.positions.set(symbol, {
        symbol,
        companyName: symbol,
        sector,
        quantity: oldQuantity + request.quantity,
        averageCost,
      });
      return this.tradeResult(symbol, request, price, total);
    }

    if (!position || request.quantity > position.quantity) {
      throw new ConflictException('Cannot sell more shares than the paper portfolio holds.');
    }
    const total = price * request.quantity;
    this.cash += total;
    if (request.quantity === position.quantity) this.positions.delete(symbol);
    else this.positions.set(symbol, { ...position, quantity: position.quantity - request.quantity });
    return this.tradeResult(symbol, request, price, total);
  }

  async stressTest(input: unknown): Promise<StressTestResult> {
    const parsed = StressTestSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues.map((issue) => issue.message));
    const request: StressTestRequest = parsed.data;
    const before = await this.getPortfolio();
    const positionImpacts = before.positions.map((position) => ({
      symbol: position.symbol,
      valueBefore: position.marketValue,
      valueAfter: position.marketValue * (1 + request.shockPercent),
    }));
    const after = before.cash + positionImpacts.reduce((sum, item) => sum + item.valueAfter, 0);
    return {
      scenario: request.scenario,
      portfolioValueBefore: before.totalValue,
      portfolioValueAfter: after,
      loss: before.totalValue - after,
      lossPercent: before.totalValue === 0 ? 0 : (before.totalValue - after) / before.totalValue,
      positionImpacts,
    };
  }

  private async tradeResult(
    symbol: string,
    request: CreatePaperTradeRequest,
    price: number,
    total: number,
  ): Promise<PaperTradeResult> {
    return {
      tradeId: randomUUID(),
      executedAt: new Date().toISOString(),
      symbol,
      side: request.side,
      quantity: request.quantity,
      executionPrice: price,
      total,
      portfolio: await this.getPortfolio(),
    };
  }
}

export function sectorFor(symbol: string): string {
  if (['HDFCBANK', 'ICICIBANK', 'SBIN', 'KOTAKBANK', 'AXISBANK'].includes(symbol)) return 'Financials';
  if (['TCS', 'INFY', 'WIPRO', 'HCLTECH', 'TECHM'].includes(symbol)) return 'Information Technology';
  if (['RELIANCE', 'ONGC', 'BPCL', 'IOC'].includes(symbol)) return 'Energy';
  return 'Unclassified';
}
