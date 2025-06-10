import React, { useState } from 'react';
import { useAdmin } from "./loggedIn";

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
      console.log('Login bem-sucedido');
    } else {
      setError('ID ou senha incorretos.');
    }
  };

  if (isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-green-100">
        <h1 className="text-2xl font-bold text-green-800 mb-4">
          Bem-vindo, {id || 'Administrador'}!
        </h1>
        <button
          onClick={logout}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          Sair
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-lg rounded-lg bg-white p-8 shadow-lg">
        <h3 className="text-2xl font-semibold text-gray-800 text-center mb-6">
          Login
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            id="id-input"
            type="text"
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder="Digite seu ID ou e-mail"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200"
            aria-label="Digite seu ID ou e-mail"
          />
          <input
            id="password-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Digite sua senha"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200"
            aria-label="Digite sua senha"
          />
          {error && (
            <p className="text-red-600 text-sm">{error}</p>
          )}
          <button
            type="submit"
            className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200"
          >
            Entrar
          </button>
        </form>
      </div>
    </div>
  );
}
