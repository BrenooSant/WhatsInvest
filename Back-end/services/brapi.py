import httpx

async def get_brapi_data(ticker: str):
    url = f"https://brapi.dev/api/quote/{ticker}?range=1d&interval=1d"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        data = response.json()
        return data.get("results", [{}])[0]
