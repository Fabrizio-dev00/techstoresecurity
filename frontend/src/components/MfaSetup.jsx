import { useState } from 'react';
import api from '../utils/api';
import { QrCode, ShieldCheck, Loader2 } from 'lucide-react';

export default function MfaSetup({ onComplete }) {
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const startSetup = async () => {
    setLoading(true);
    try {
      const res = await api.post('/auth/mfa/setup');
      setQrCode(res.data.qrCode);
      setSecret(res.data.secret);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Error iniciando configuración');
    } finally {
      setLoading(false);
    }
  };

  const verifySetup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/mfa/verify', { token: code });
      setStep(3);
      if (onComplete) {
        setTimeout(onComplete, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Código incorrecto');
    } finally {
      setLoading(false);
    }
  };

  if (step === 1) {
    return (
      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 max-w-md w-full">
        <h3 className="text-xl font-bold text-white flex items-center mb-4">
          <ShieldCheck className="mr-2 text-blue-500" /> Proteger Cuenta
        </h3>
        <p className="text-slate-400 mb-6">
          Aumenta la seguridad de tu cuenta habilitando la autenticación de dos factores (MFA).
        </p>
        <button
          onClick={startSetup}
          disabled={loading}
          className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold transition-colors flex justify-center items-center"
        >
          {loading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Configurar ahora'}
        </button>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 max-w-md w-full">
        <h3 className="text-xl font-bold text-white flex items-center mb-4">
          <QrCode className="mr-2 text-blue-500" /> Escanea el código
        </h3>
        <p className="text-sm text-slate-400 mb-4">
          Usa Google Authenticator, Authy o una app similar para escanear este código QR.
        </p>
        <div className="flex justify-center bg-white p-4 rounded-xl mb-4">
          {qrCode && <img src={qrCode} alt="QR Code" className="w-48 h-48" />}
        </div>
        <p className="text-xs text-center text-slate-500 mb-6">
          Clave secreta: <span className="font-mono text-slate-300">{secret}</span>
        </p>
        <form onSubmit={verifySetup}>
          <input
            type="text"
            required
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-center text-2xl tracking-widest text-white mb-4 focus:ring-2 focus:ring-blue-500"
            placeholder="000000"
          />
          {error && <p className="text-red-400 text-sm mb-4 text-center">{error}</p>}
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-xl font-semibold transition-colors flex justify-center items-center disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Verificar e Habilitar'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 p-6 rounded-2xl border border-green-500/50 max-w-md w-full text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20 mb-4">
        <ShieldCheck className="w-8 h-8 text-green-500" />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">¡MFA Habilitado!</h3>
      <p className="text-slate-400">Tu cuenta ahora está protegida.</p>
    </div>
  );
}
