from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from services import brapi

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "API do WhatsInvest está rodando!"}

@app.get("/api/companies")
async def get_companies(limit: int = 15):
    return await brapi.get_companies(limit)

@app.get("/api/company/{ticker}")
async def get_company(ticker: str):
    try:
        # Reutiliza a lógica de get_companies, mas para um único ticker
        companies = await brapi.get_companies(limit=1)  # Busca a lista para encontrar o ticker
        company = next((c for c in companies if c["ticker"] == ticker), None)
        if not company:
            # Se não encontrar na lista inicial, busca diretamente
            data = await brapi.fetch_company_data(ticker)
            result = data["results"][0]

            # Dados financeiros
            financial = result.get("financialData", {})
            market_cap = result.get("marketCap")
            total_revenue = financial.get("totalRevenue")
            ps = market_cap / total_revenue if market_cap and total_revenue else 0.0

            # ROE
            roe_raw = financial.get("returnOnEquity")
            roe = roe_raw * 100 if roe_raw is not None else 0.0

            # P/L
            key_stats = result.get("defaultKeyStatistics", {})
            eps = key_stats.get("trailingEps")
            price = financial.get("currentPrice", result.get("regularMarketPrice", 0))
            pl = price / eps if eps and eps != 0 else 0.0

            # DY
            dividends = result.get("dividendsData", {}).get("cashDividends", [])
            dy = brapi.calculate_dividend_yield(dividends, price)

            company = {
                "nome": result.get("longName") or result.get("shortName") or result.get("symbol"),
                "ticker": result.get("symbol"),
                "preco": price,
                "pl": pl,
                "roe": roe,
                "dy": dy,
                "ps": ps,
                "variacao": result.get("regularMarketChangePercent", 0),
            }
        return company
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Empresa com ticker {ticker} não encontrada: {str(e)}")