import React, { useState } from 'react';
import { useAdmin } from "./loggedIn";
import { Card, botao, campo, cx } from "@whatsinvest/ui-web";

export default function Edit() {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, logout, isAdmin } = useAdmin();

  const REAL_ID = import.meta.env.VITE_REAL_ID;
  const REAL_PASSWORD = import.meta.env.VITE_REAL_PASSWORD;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!id || !password) {
      setError('Por favor, preencha todos os campos.');
      return;
    }

    if (id === REAL_ID && password === REAL_PASSWORD) {
      login();
    } else {
      setError('ID ou senha incorretos.');
    }
  };

  if (isAdmin) {
    return (
      <div className="container-page grid min-h-[70vh] place-items-center py-12">
        <Card className="w-full max-w-md p-8 text-center">
          <h1 className="text-xl font-bold text-ink">Bem-vindo, {id || "administrador"}!</h1>
          <p className="mt-2 text-sm text-ink-soft">Você já pode editar os resumos executivos nas páginas das empresas.</p>
          <button onClick={logout} className={cx(botao.secundario, "mt-6")}>
            Sair
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-12">
      <Card className="w-full max-w-md p-8">
        <h1 className="mb-6 text-center text-xl font-bold text-ink">Acesso do administrador</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder="ID ou e-mail"
            className={campo}
            aria-label="ID ou e-mail"
            autoComplete="username"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha"
            className={campo}
            aria-label="Senha"
            autoComplete="current-password"
          />
          {error && <p className="text-sm text-down">{error}</p>}
          <button type="submit" className={cx(botao.primario, "w-full")}>
            Entrar
          </button>
        </form>
      </Card>
    </div>
  );
}
