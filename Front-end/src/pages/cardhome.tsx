import React from 'react';
import './carousel.css'; // <- arquivo CSS que você vai criar

const Cardhome = () => {
  return (
    <section className="max-w-8xl mx-40 mt-10 px-2">
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">Empresas recentes</h2>

      <div className="overflow-hidden group">
        <div className="flex gap-6 animate-carousel group-hover:paused">
          {Array(8).fill(0).map((_, i) => (
            <div
              key={i}
              className="min-w-[250px] bg-white border border-gray-300 rounded-lg p-6 text-center shadow-md"
            >
              <h3 className="text-lg font-semibold text-gray-900">Empresa A</h3>
              <p className="text-gray-600 mb-6">ABCD3</p>

              <div className="grid grid-cols-2 text-sm gap-y-4 mb-4">
                <div>
                  <p className="text-gray-800">P/L</p>
                  <p className="text-green-500 font-semibold">12,5</p>
                </div>
                <div>
                  <p className="text-gray-800">ROE</p>
                  <p className="text-green-500 font-semibold">14,5</p>
                </div>
                <div>
                  <p className="text-gray-800">DY</p>
                  <p className="text-green-500 font-semibold">19,5</p>
                </div>
                <div>
                  <p className="text-gray-800">PS</p>
                  <p className="text-green-500 font-semibold">2,5</p>
                </div>
              </div>

              <button className="text-sm px-6 py-1 bg-green-500 text-white rounded-md hover:bg-green-600">
                Ver detalhes
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Cardhome;
