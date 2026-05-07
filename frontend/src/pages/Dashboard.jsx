import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import MfaSetup from '../components/MfaSetup';
import { LogOut, LayoutDashboard, Settings, Package, Plus, Trash2, Edit2, ShieldAlert, X, Loader2 } from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [roles, setRoles] = useState([]);
  const [showMfa, setShowMfa] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '', descripcion: '', precio: '', stock: '', categoria: '', tienda_id: '', es_premium: false
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const storedRoles = localStorage.getItem('roles');
    if (storedRoles) {
      setRoles(JSON.parse(storedRoles));
    }
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('roles');
    navigate('/login');
  };

  const handleDelete = async (id) => {
    if (!confirm('¿Estás seguro de eliminar este producto?')) return;
    try {
      await api.delete(`/products/${id}`);
      fetchProducts();
    } catch (err) {
      alert(err.response?.data?.message || 'Error eliminando producto');
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData({ nombre: '', descripcion: '', precio: '', stock: '', categoria: '', tienda_id: '', es_premium: false });
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      nombre: product.nombre,
      descripcion: product.descripcion || '',
      precio: product.precio.toString(),
      stock: product.stock.toString(),
      categoria: product.categoria,
      tienda_id: product.tienda_id.toString(),
      es_premium: product.es_premium
    });
    setFormError('');
    setShowModal(true);
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      let payload;
      // Empleados solo pueden modificar stock
      if (isEmployee && !isAdmin && editingProduct) {
        payload = { stock: formData.stock };
      // Gerentes no pueden cambiar categoría al editar
      } else if (isManager && !isAdmin && editingProduct) {
        payload = {
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          precio: formData.precio,
          stock: formData.stock,
          tienda_id: formData.tienda_id,
          es_premium: formData.es_premium
        };
      } else {
        payload = {
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          precio: formData.precio,
          stock: formData.stock,
          categoria: formData.categoria,
          tienda_id: formData.tienda_id,
          es_premium: formData.es_premium
        };
      }

      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Error guardando producto');
    } finally {
      setFormLoading(false);
    }
  };

  const isAdmin = roles.includes('Admin');
  const isManager = roles.includes('Gerente');
  const isEmployee = roles.includes('Empleado');
  const isAuditor = roles.includes('Auditor');

  return (
    <div className="min-h-screen bg-slate-900 text-slate-300 font-sans selection:bg-blue-500/30">
      <nav className="bg-slate-800 border-b border-slate-700 sticky top-0 z-50 backdrop-blur-md bg-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-tr from-blue-600 to-purple-600 p-2 rounded-xl">
                <LayoutDashboard className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl text-white tracking-tight">TechStore App</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="bg-slate-700 px-3 py-1 rounded-full text-xs font-medium text-slate-300 border border-slate-600">
                Roles: {roles.join(', ')}
              </span>
              <button
                onClick={() => setShowMfa(!showMfa)}
                className="p-2 text-slate-400 hover:text-white transition-colors"
                title="Configurar MFA"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-red-400 hover:text-red-300 px-4 py-2 rounded-xl transition-colors border border-slate-700"
              >
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showMfa && (
          <div className="mb-8 flex justify-center">
            <MfaSetup onComplete={() => setShowMfa(false)} />
          </div>
        )}

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white flex items-center">
            <Package className="mr-3 text-blue-500" />
            Inventario de Productos
          </h1>
          {!isAuditor && (
            <button
              onClick={openCreateModal}
              className="flex items-center bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl transition-colors font-medium"
            >
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Producto
            </button>
          )}
        </div>

        <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden shadow-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/50 text-slate-400 text-sm border-b border-slate-700">
                <th className="p-4 font-semibold">ID</th>
                <th className="p-4 font-semibold">Nombre</th>
                <th className="p-4 font-semibold">Categoría</th>
                <th className="p-4 font-semibold">Precio</th>
                <th className="p-4 font-semibold">Stock</th>
                <th className="p-4 font-semibold">Tienda ID</th>
                <th className="p-4 font-semibold">Premium</th>
                <th className="p-4 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {products.map(product => (
                <tr key={product.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="p-4 font-mono text-xs text-slate-500">#{product.id}</td>
                  <td className="p-4 text-white font-medium">{product.nombre}</td>
                  <td className="p-4">
                    <span className="bg-slate-700 text-slate-300 px-2 py-1 rounded text-xs">
                      {product.categoria}
                    </span>
                  </td>
                  <td className="p-4 text-emerald-400 font-medium">${product.precio.toFixed(2)}</td>
                  <td className="p-4">
                    <span className={`font-mono font-medium ${product.stock < 10 ? 'text-red-400' : 'text-slate-300'}`}>
                      {product.stock}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400">{product.tienda_id}</td>
                  <td className="p-4">
                    {product.es_premium ? (
                      <span className="text-yellow-500 text-xs font-bold border border-yellow-500/30 bg-yellow-500/10 px-2 py-1 rounded">PRO</span>
                    ) : (
                      <span className="text-slate-500 text-xs">NO</span>
                    )}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {!isAuditor && (
                      <>
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-2 text-slate-400 hover:text-blue-400 transition-colors rounded-lg hover:bg-slate-700"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {(!isEmployee || isAdmin) && (
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="p-2 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-slate-700"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-500">
                    <ShieldAlert className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    No hay productos disponibles para mostrar con tus permisos actuales.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Modal Crear/Editar Producto */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl w-full max-w-lg mx-4 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Empleado editando: solo mostrar Stock */}
              {isEmployee && !isAdmin && editingProduct ? (
                <>
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 mb-2">
                    <p className="text-sm text-blue-400">Como Empleado, solo puedes modificar el stock.</p>
                  </div>
                  <div className="text-sm text-slate-400 mb-2">
                    <span className="font-medium text-white">{editingProduct.nombre}</span> — {editingProduct.categoria}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Stock</label>
                    <input type="number" name="stock" required value={formData.stock} onChange={handleFormChange}
                      className="w-full bg-slate-900/50 border border-slate-700 rounded-xl text-white py-2.5 px-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Nombre</label>
                    <input type="text" name="nombre" required value={formData.nombre} onChange={handleFormChange}
                      className="w-full bg-slate-900/50 border border-slate-700 rounded-xl text-white py-2.5 px-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Descripción</label>
                    <input type="text" name="descripcion" value={formData.descripcion} onChange={handleFormChange}
                      className="w-full bg-slate-900/50 border border-slate-700 rounded-xl text-white py-2.5 px-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">Precio</label>
                      <input type="number" step="0.01" name="precio" required value={formData.precio} onChange={handleFormChange}
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-xl text-white py-2.5 px-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">Stock</label>
                      <input type="number" name="stock" required value={formData.stock} onChange={handleFormChange}
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-xl text-white py-2.5 px-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">Categoría</label>
                      <input type="text" name="categoria" required value={formData.categoria} onChange={handleFormChange}
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-xl text-white py-2.5 px-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">Tienda ID</label>
                      <input type="number" name="tienda_id" required value={formData.tienda_id} onChange={handleFormChange}
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-xl text-white py-2.5 px-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <input type="checkbox" name="es_premium" id="es_premium" checked={formData.es_premium} onChange={handleFormChange}
                      className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-blue-500" />
                    <label htmlFor="es_premium" className="text-sm text-slate-300">Producto Premium</label>
                  </div>
                </>
              )}

              {formError && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-3">
                  <p className="text-sm text-red-400">{formError}</p>
                </div>
              )}

              <div className="flex space-x-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-slate-600 rounded-xl text-slate-300 hover:bg-slate-700 transition-colors text-sm font-medium">
                  Cancelar
                </button>
                <button type="submit" disabled={formLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-xl text-white text-sm font-semibold transition-all disabled:opacity-50 flex justify-center items-center">
                  {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingProduct ? 'Guardar Cambios' : 'Crear Producto')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
