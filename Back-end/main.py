from fastapi import FastAPI
from services.brapi import get_brapi_data
from services.xml_scraper import get_xml_data

app = FastAPI()

@app.get("/empresa/{ticker}")
async def get_empresa_data(ticker: str):
    brapi_data = await get_brapi_data(ticker)
    xml_data = get_xml_data()
    
    return {
        "ticker": ticker.upper(),
        "brapi": brapi_data,
        "xml_info": xml_data
    }
