import React, { useState } from "react";

type Resultado = {
  valorFinal: string | null;
  valorInvestido: string | null;
  jurosAcumulado: string | null;
};

const Calculadora = () => {
  const [modo, setModo] = useState<"juros" | "aposentadoria">("juros");

  // Juros compostos
  const [valInicial, setValInicial] = useState("");
  const [aporte, setAporte] = useState("");
  const [taxa, setTaxa] = useState("");
  const [tempo, setTempo] = useState("");
  const [periodo, setPeriodo] = useState("meses");

  const [resultado, setResultado] = useState<Resultado>({
    valorFinal: null,
    valorInvestido: null,
    jurosAcumulado: null,
  });

  // Aposentadoria
  const [genero, setGenero] = useState("");
  const [dataNasc, setDataNasc] = useState("");
  const [anosContrib, setAnosContrib] = useState("");
  const [mesesContrib, setMesesContrib] = useState("");

  const [resAposent, setResAposent] = useState<{ necessario: string; falta: string } | null>(null);

  const calcularJuros = () => {
    const P = parseFloat(valInicial) || 0;
    const PMT = parseFloat(aporte) || 0;
    const i = (parseFloat(taxa) || 0) / 100;
    const n = parseInt(tempo) * (periodo === "anos" ? 12 : 1);

    const montante = P * Math.pow(1 + i, n) + PMT * ((Math.pow(1 + i, n) - 1) / i);
    const investido = P + PMT * n;
    const juros = montante - investido;

    setResultado({
      valorFinal: montante.toFixed(2),
      valorInvestido: investido.toFixed(2),
      jurosAcumulado: juros.toFixed(2),
    });
  };

  const calcularAposentadoria = () => {
    if (!genero || !dataNasc) return;

    const dataNascimento = new Date(dataNasc);
    const hoje = new Date();

    const idade = hoje.getFullYear() - dataNascimento.getFullYear();
    const anosContribuicao = parseInt(anosContrib) || 0;
    const mesesContribuicao = parseInt(mesesContrib) || 0;

    const totalContribMeses = anosContribuicao * 12 + mesesContribuicao;

    const idadeMinima = genero === "masculino" ? 65 : 62;
    const contribuicaoMinimaMeses = (genero === "masculino" ? 20 : 15) * 12;

    const faltaContribuicaoMeses = Math.max(contribuicaoMinimaMeses - totalContribMeses, 0);

    const faltaContribAnos = Math.floor(faltaContribuicaoMeses / 12);
    const faltaContribMesesRestantes = faltaContribuicaoMeses % 12;

    const textoTempoFalta = faltaContribuicaoMeses === 0
      ? "Você já completou o tempo mínimo de contribuição."
      : `${faltaContribAnos} anos e ${faltaContribMesesRestantes} meses`;

    setResAposent({
      necessario: `${idadeMinima} anos de idade e ${contribuicaoMinimaMeses / 12} anos de contribuição`,
      falta: textoTempoFalta
    });
  };

  const renderFormularioAposentadoria = () => (
    <>
      <div className="flex flex-col gap-4">
        <select
          value={genero}
          onChange={(e) => setGenero(e.target.value)}
          className="input-style"
        >
          <option value="">Gênero</option>
          <option value="masculino">Masculino</option>
          <option value="feminino">Feminino</option>
        </select>

        <input
          type="date"
          value={dataNasc}
          onChange={(e) => setDataNasc(e.target.value)}
          className="input-style"
        />

<div>
  <p className="mb-1 font-medium text-sm text-gray-700">Tempo de contribuição</p>
  <div className="flex gap-4">
    <div className="flex items-center gap-2">
      <input
        type="number"
        value={anosContrib}
        onChange={(e) => setAnosContrib(e.target.value)}
        className="input-style w-20"
      />
      <span>Anos</span>
    </div>
    <div className="flex items-center gap-2">
      <input
        type="number"
        value={mesesContrib}
        onChange={(e) => setMesesContrib(e.target.value)}
        className="input-style w-20"
      />
      <span>Meses</span>
    </div>
  </div>
</div>

      </div>

      <button
        onClick={calcularAposentadoria}
        className="bg-black text-white font-bold py-2 rounded-full mt-6 w-full hover:bg-green-600 transition"
      >
        CALCULAR
      </button>

      {resAposent && (
        <div className="mt-6 border-t pt-4 flex justify-around text-center text-sm font-semibold text-gray-700">
          <div>
            <p>Tempo necessário</p>
            <p className="text-black text-lg">{resAposent.necessario}</p>
          </div>
          <div>
            <p>Tempo ainda preciso</p>
            <p className="text-black text-lg">{resAposent.falta}</p>
          </div>
        </div>
      )}
    </>
  );

  return (
    <section className="bg-[#f5f5f5] min-h-screen flex flex-col items-center justify-start px-4 pt-0 pb-15">
      <h2 className="text-3xl font-bold text-center mb-8">
        Planeje seu futuro financeiro <br />
        <span className="text-green-600">com inteligência.</span>
      </h2>

      <div className="bg-white p-6 md:p-8 rounded-xl shadow-lg w-full h-110 max-w-md border border-gray-300">
        <div className="flex justify-center mb-5">
          <button
            onClick={() => setModo("juros")}
            className={`font-bold mr-2 ${modo === "juros" ? "text-green-600" : "text-black"}`}
          >
            Juros compostos
          </button>
          <span className="text-gray-400">/</span>
          <button
            onClick={() => setModo("aposentadoria")}
            className={`font-bold ml-2 ${modo === "aposentadoria" ? "text-green-600" : "text-black"}`}
          >
            Aposentadoria
          </button>
        </div>

        {modo === "juros" ? (
          <>
            <div className="flex flex-col gap-5">
              <input
                type="number"
                placeholder="Valor inicial (R$)"
                value={valInicial}
                onChange={(e) => setValInicial(e.target.value)}
                className="input-style"
              />
              <input
                type="number"
                placeholder="Aportes Mensais (R$)"
                value={aporte}
                onChange={(e) => setAporte(e.target.value)}
                className="input-style"
              />
              <input
                type="number"
                placeholder="Taxa de Juros (% ao mês)"
                value={taxa}
                onChange={(e) => setTaxa(e.target.value)}
                className="input-style"
              />
            </div>
            <div className="flex gap-5 mt-6">
              <input
                type="number"
                placeholder="Período"
                value={tempo}
                onChange={(e) => setTempo(e.target.value)}
                className="input-style flex-1"
              />
              <select
                className="input-style w-28"
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
              >
                <option value="meses">Meses</option>
                <option value="anos">Anos</option>
              </select>
            </div>
            <button
              onClick={calcularJuros}
              className="bg-black text-white font-bold py-2 rounded-full mt-6 w-full hover:bg-green-600 transition"
            >
              CALCULAR
            </button>

            {resultado.valorFinal && (
              <div className="mt-6 border-t pt-4 flex justify-around text-center text-sm font-semibold text-gray-700">
                <div>
                  <p>Valor Final</p>
                  <p className="text-black text-lg">R$ {resultado.valorFinal}</p>
                </div>
                <div>
                  <p>Valor Investido</p>
                  <p className="text-black text-lg">R$ {resultado.valorInvestido}</p>
                </div>
                <div>
                  <p>Juros acumulado</p>
                  <p className="text-black text-lg">R$ {resultado.jurosAcumulado}</p>
                </div>
              </div>
            )}
          </>
        ) : (
          renderFormularioAposentadoria()
        )}
      </div>
    </section>
  );
};

export default Calculadora;
