import httpx
from lxml import etree

async def get_data_from_xml(url: str):
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        xml = etree.fromstring(response.content)

    # Exemplo: extrair nome de empresa
    nome_empresa = xml.findtext(".//NomeEmpresa")
    return {"nome_empresa": nome_empresa}
