/** Mensagem que a API devolveu para o campo, embaixo dele. */
export function ErroCampo({ mensagem, id }: { mensagem?: string | null; id?: string }) {
  if (!mensagem) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-down">
      {mensagem}
    </p>
  );
}
