from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from services import brapi
from services import recents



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


@app.get("/api/empresas/recentes")
async def empresas_recentes():
    return await recents.get_recent_companies()

@app.get("/api/companies")
async def get_companies(limit: int = 15):
    return await brapi.get_companies(limit)

# ➕ Adicione esta rota abaixo:
@app.get("/api/company/{ticker}")
async def get_company(ticker: str):
    try:
        data = await brapi.fetch_company_data(ticker)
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
        dy = brapi.calculate_dividend_yield(dividends, price)

        return {
            "nome": result.get("longName") or result.get("shortName") or result.get("symbol"),
            "ticker": result.get("symbol"),
            "preco": price,
            "variacao": result.get("regularMarketChangePercent", 0),
            "roe": roe,
            "dy": dy,
            "pl": pl,
            "ps": ps,
            "logoUrl": result.get("logourl") or result.get("logo_url")  # opcional
        }

    except Exception as e:
        return {"error": f"Erro ao buscar dados da empresa {ticker}: {str(e)}"}
