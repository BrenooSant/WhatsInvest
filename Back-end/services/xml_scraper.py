from lxml import etree

def get_xml_data():
    xml_string = """
    <empresa>
        <nome>Empresa Exemplo S.A.</nome>
        <setor>Financeiro</setor>
        <categoria>Banco</categoria>
    </empresa>
    """
    root = etree.fromstring(xml_string)
    return {
        "nome": root.findtext("nome"),
        "setor": root.findtext("setor"),
        "categoria": root.findtext("categoria")
    }
