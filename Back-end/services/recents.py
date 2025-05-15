# services/recentes.py
import httpx
from datetime import datetime
from typing import List, Dict, Any

BRAPI_TOKEN = "nRWJbH5Bp5SGETJjtpSrNi"

async def fetch_company_data(ticker: str) -> Dict[str, Any]:
    url = f"https://brapi.dev/api/quote/{ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&dividends=true&token={BRAPI_TOKEN}"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        response.raise_for_status()
        return response.json()

def calculate_dividend_yield(dividends: List[Dict], price: float) -> float:
    if not dividends or price == 0:
        return 0.0

    one_year_ago = datetime(2024, 5, 13)
    total_dividends = 0.0

    for dividend in dividends:
        payment_date = dividend.get("paymentDate")
        if payment_date:
            try:
                payment_date = datetime.strptime(payment_date, "%Y-%m-%dT%H:%M:%S.%fZ")
                if one_year_ago <= payment_date <= datetime(2025, 5, 13):
                    total_dividends += dividend["rate"]
            except ValueError:
                continue

    return (total_dividends / price) * 100 if total_dividends > 0 else 0.0

async def get_recent_companies(limit: int = 8) -> List[Dict[str, Any]]:
    url = f"https://brapi.dev/api/quote/list?limit={limit}&token={BRAPI_TOKEN}"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        response.raise_for_status()
        tickers = [stock["stock"] for stock in response.json()["stocks"]]

    companies = []

    for ticker in tickers:
        try:
            data = await fetch_company_data(ticker)
            result = data["results"][0]

            financial = result.get("financialData", {})
            market_cap = result.get("marketCap")
            total_revenue = financial.get("totalRevenue")
            ps = market_cap / total_revenue if market_cap and total_revenue else 0.0

            roe_raw = financial.get("returnOnEquity")
            roe = roe_raw * 100 if roe_raw is not None else 0.0

            key_stats = result.get("defaultKeyStatistics", {})
            eps = key_stats.get("trailingEps")
            price = financial.get("currentPrice", result.get("regularMarketPrice", 0))
            pl = price / eps if eps and eps != 0 else 0.0

            dividends = result.get("dividendsData", {}).get("cashDividends", [])
            dy = calculate_dividend_yield(dividends, price)

            company_data = {
                "nome": result.get("longName") or result.get("shortName") or result.get("symbol"),
                "ticker": result.get("symbol"),
                "preco": price,
                "pl": pl,
                "roe": roe,
                "dy": dy,
                "ps": ps,
                "variacao": result.get("regularMarketChangePercent", 0)
            }
            companies.append(company_data)
        except Exception as e:
            print(f"[ERRO] {ticker}: {e}")
            continue

    return companies
