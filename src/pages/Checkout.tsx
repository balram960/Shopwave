import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { Check, CreditCard, MapPin, Package, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';

export default function Checkout() {
  const { cart, cartTotal, user, clearCart } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);

  const [shipping, setShipping] = useState({
    fullName: user?.email || '',
    address: '',
    city: '',
    zip: '',
    country: 'United States',
  });
  const [payment, setPayment] = useState({
    cardNumber: '',
    expiry: '',
    cvc: '',
    nameOnCard: '',
  });

  if (cart.length === 0 && !confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="text-gray-500 mt-2">Add items before checking out</p>
        <button
          onClick={() => navigate('/')}
          className="mt-6 px-6 py-3 rounded-full bg-slate-900 text-white font-medium hover:bg-slate-800 transition"
        >
          Browse Products
        </button>
      </div>
    );
  }

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <Check className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Order Confirmed!</h1>
          <p className="text-gray-500 mt-2">
            Order #{confirmedOrder.id} · Total ${Number(confirmedOrder.total_amount).toFixed(2)}
          </p>
          <div className="mt-6 text-left bg-gray-50 rounded-2xl p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Order Items</h2>
            <div className="space-y-2">
              {confirmedOrder.items.map((item: any) => (
                <div key={item.product_id} className="flex justify-between text-sm">
                  <span className="text-slate-700">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-medium text-slate-900">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => navigate('/')}
            className="mt-6 px-8 py-3 rounded-full bg-slate-900 text-white font-medium hover:bg-slate-800 transition"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  const steps = [
    { num: 1, label: 'Shipping', icon: MapPin },
    { num: 2, label: 'Payment', icon: CreditCard },
    { num: 3, label: 'Review', icon: Package },
  ];

  const placeOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/orders', {
        items: cart.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        shippingAddress: shipping,
      });
      setConfirmedOrder(res.data.order);
      clearCart();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1)
      return shipping.fullName && shipping.address && shipping.city && shipping.zip;
    if (step === 2)
      return payment.cardNumber && payment.expiry && payment.cvc && payment.nameOnCard;
    return true;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl font-bold text-slate-900 mb-8">Checkout</h1>

      {/* Stepper */}
      <div className="flex items-center justify-center mb-10">
        {steps.map((s, i) => (
          <div key={s.num} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center font-semibold text-sm transition ${
                  step >= s.num
                    ? 'bg-slate-900 text-white'
                    : 'bg-gray-100 text-gray-400'
                }`}
              >
                {step > s.num ? <Check className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
              </div>
              <span
                className={`mt-2 text-xs font-medium ${
                  step >= s.num ? 'text-slate-900' : 'text-gray-400'
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`w-16 sm:w-24 h-0.5 mx-2 mb-6 ${
                  step > s.num ? 'bg-slate-900' : 'bg-gray-200'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">Shipping Address</h2>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                  <input
                    value={shipping.fullName}
                    onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Address</label>
                  <input
                    value={shipping.address}
                    onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
                    placeholder="123 Main Street"
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">City</label>
                    <input
                      value={shipping.city}
                      onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">ZIP Code</label>
                    <input
                      value={shipping.zip}
                      onChange={(e) => setShipping({ ...shipping, zip: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Country</label>
                  <input
                    value={shipping.country}
                    onChange={(e) => setShipping({ ...shipping, country: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">Payment Details</h2>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Card Number</label>
                  <input
                    value={payment.cardNumber}
                    onChange={(e) => setPayment({ ...payment, cardNumber: e.target.value })}
                    placeholder="4242 4242 4242 4242"
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Name on Card</label>
                  <input
                    value={payment.nameOnCard}
                    onChange={(e) => setPayment({ ...payment, nameOnCard: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Expiry</label>
                    <input
                      value={payment.expiry}
                      onChange={(e) => setPayment({ ...payment, expiry: e.target.value })}
                      placeholder="MM/YY"
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">CVC</label>
                    <input
                      value={payment.cvc}
                      onChange={(e) => setPayment({ ...payment, cvc: e.target.value })}
                      placeholder="123"
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-400 pt-2">
                  This is a demo store. No real payment will be processed.
                </p>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-slate-900">Review Your Order</h2>
                <div className="rounded-xl bg-gray-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-700 mb-2">Shipping To</h3>
                  <p className="text-sm text-slate-600">
                    {shipping.fullName}<br />
                    {shipping.address}<br />
                    {shipping.city}, {shipping.zip}<br />
                    {shipping.country}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-700 mb-2">Payment</h3>
                  <p className="text-sm text-slate-600">
                    Card ending in {payment.cardNumber.slice(-4) || '••••'}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">Items</h3>
                  <div className="space-y-2">
                    {cart.map((item) => (
                      <div key={item.product.id} className="flex justify-between text-sm">
                        <span className="text-slate-700">
                          {item.product.name} × {item.quantity}
                        </span>
                        <span className="font-medium text-slate-900">
                          ${(item.product.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {error && (
                  <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
                    {error}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between mt-6 pt-6 border-t border-gray-100">
              <button
                onClick={() => (step > 1 ? setStep(step - 1) : navigate('/'))}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium text-slate-600 hover:bg-gray-100 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                {step > 1 ? 'Back' : 'Cancel'}
              </button>
              {step < 3 ? (
                <button
                  onClick={() => setStep(step + 1)}
                  disabled={!canProceed()}
                  className="flex items-center gap-1.5 px-6 py-2.5 rounded-full text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={placeOrder}
                  disabled={loading}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 transition"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Processing...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Place Order
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sticky top-24">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Order Summary</h2>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.product.id} className="flex gap-3">
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="w-14 h-14 rounded-lg object-cover bg-gray-50"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-900">
                    ${(item.product.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Subtotal</span>
                <span>${cartTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>Shipping</span>
                <span className="text-green-600 font-medium">Free</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-gray-100">
                <span>Total</span>
                <span>${cartTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
