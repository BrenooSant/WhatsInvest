from unittest.mock import MagicMock

import pytest

from infra.brapi.cliente import ClienteBrapi, ErroBrapi


def _resposta(status, texto):
    r = MagicMock(status_code=status, text=texto)
    r.json.return_value = {"error": True, "message": texto}
    return r


def test_limite_do_plano_nao_divide_o_lote_nem_insiste():
    cliente = ClienteBrapi()
    cliente._sessao = MagicMock()
    cliente._sessao.get.return_value = _resposta(400, "Seu plano permite no máximo 1 ativo(s) por requisição.")
    with pytest.raises(ErroBrapi) as erro:
        cliente.cotacoes(["PETR4", "VALE3", "WEGE3", "ITUB4"])
    assert erro.value.recusado
    assert cliente._sessao.get.call_count == 1
