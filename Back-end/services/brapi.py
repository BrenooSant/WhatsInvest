from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import httpx
from datetime import datetime
from typing import List, Dict, Any

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Token da Brapi
BRAPI_TOKEN = "nRWJbH5Bp5SGETJjtpSrNi"

async def fetch_company_data(ticker: str) -> Dict[str, Any]:
    url = f"https://brapi.dev/api/quote/{ticker}?modules=financialData,defaultKeyStatistics,incomeStatementHistory,balanceSheetHistory&dividends=true&token={BRAPI_TOKEN}"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        response.raise_for_status()
        data = response.json()
        print(f"Dados brutos para {ticker}: financialData={data.get('results', [{}])[0].get('financialData', {})}")
        print(f"DefaultKeyStatistics para {ticker}: defaultKeyStatistics={data.get('results', [{}])[0].get('defaultKeyStatistics', {})}")
        print(f"IncomeStatementHistory para {ticker}: incomeStatementHistory={data.get('results', [{}])[0].get('incomeStatementHistory', {})}")
        print(f"BalanceSheetHistory para {ticker}: balanceSheetHistory={data.get('results', [{}])[0].get('balanceSheetHistory', {})}")
        print(f"DividendsData para {ticker}: dividendsData={data.get('results', [{}])[0].get('dividendsData', {})}")
        return data

def calculate_dividend_yield(dividends: List[Dict], price: float) -> float:
    if not dividends or price == 0:
        print(f"Sem dividendos ou preço inválido: dividends={len(dividends)}, price={price}")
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
                print(f"Erro ao parsear data de pagamento para {dividend}: {payment_date}")
                continue

    dy = (total_dividends / price) * 100 if total_dividends > 0 else 0.0
    print(f"Dividend Yield calculado: total_dividends={total_dividends}, price={price}, dy={dy}")
    return dy

@app.get("/api/companies", response_model=List[Dict])
async def get_companies(limit: int = 15):
    print(f"Chamando /api/companies com limit={limit}")
    url = f"https://brapi.dev/api/quote/list?limit={limit}&token={BRAPI_TOKEN}"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        response.raise_for_status()
        tickers = [stock["stock"] for stock in response.json()["stocks"]]
        print(f"Tickers obtidos: {tickers}")

    companies = []

    for ticker in tickers:
        try:
            data = await fetch_company_data(ticker)
            result = data["results"][0]

            # Dados financeiros
            financial = result.get("financialData", {})
            market_cap = result.get("marketCap")
            total_revenue = financial.get("totalRevenue")
            ps = market_cap / total_revenue if market_cap and total_revenue else 0.0
            print(f"P/S para {ticker}: marketCap={market_cap}, totalRevenue={total_revenue}, ps={ps}")

            # ROE
            roe_raw = financial.get("returnOnEquity")
            roe = roe_raw * 100 if roe_raw is not None else 0.0
            print(f"ROE para {ticker}: returnOnEquity={roe_raw}, roe={roe}")

            # P/L
            key_stats = result.get("defaultKeyStatistics", {})
            eps = key_stats.get("trailingEps")
            price = financial.get("currentPrice", result.get("regularMarketPrice", 0))
            pl = price / eps if eps and eps != 0 else 0.0
            print(f"P/L para {ticker}: price={price}, eps={eps}, pl={pl}")

            # DY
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
            print(f"Erro ao processar {ticker}: {e}")
            continue

    return companies