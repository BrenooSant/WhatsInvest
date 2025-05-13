from fastapi import FastAPI
from services import brapi, xml_scraper

app = FastAPI()

@app.get("/")
def read_root():
    return {"message": "API do WhatsInvest está rodando!"}
