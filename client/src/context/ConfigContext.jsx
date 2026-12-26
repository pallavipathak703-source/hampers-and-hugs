import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiUrl } from '../utils/api';

const ConfigContext = createContext();

export const ConfigProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    storeName: 'Hampers & Hugs',
    tagline: 'A little hamper, a lot of hugs.',
    whatsappNumber: '',
    supportEmail: 'hello@hampersandhugs.com',
    currency: '₹',
    freeShippingThreshold: 1499,
    defaultShippingFee: 100,
    enableCod: false,
    enableRazorpay: false,
    packagingOptions: [
      {
        id: 'box-pink',
        name: 'Blush Zippered Travel Jewellery Box',
        description: 'Blush-pink zippered jewellery organiser box with 3 necklace hooks, ring rolls, and soft cream compartments.',
        price: 100,
        image: '/images/blush-jewellery-box-100.jpg',
        tone: 'blush',
        isDefault: true,
      },
      {
        id: 'box-cream',
        name: 'Ivory Cream Linen Box',
        description: 'Minimal cream rigid box ideal for jewellery and personalised notes.',
        price: 0,
        image: '',
        tone: 'cream',
        isDefault: false,
      },
      {
        id: 'box-burgundy',
        name: 'Burgundy Luxe Gift Box',
        description: 'Deep burgundy keepsake box suited for anniversaries and special occasions.',
        price: 0,
        image: '',
        tone: 'burgundy',
        isDefault: false,
      },
      {
        id: 'box-gold',
        name: 'Soft Gold Accent Box',
        description: 'Neutral gift box accented with soft gold detailing — price editable in Admin.',
        price: 0,
        image: '',
        tone: 'gold',
        isDefault: false,
      },
    ],
    ribbonOptions: [
      { id: 'ribbon-rosegold', name: 'Rose Gold Satin', colorHex: '#C5897A', isDefault: true },
      { id: 'ribbon-wine', name: 'Wine Velvet', colorHex: '#5E1224', isDefault: false },
      { id: 'ribbon-champagne', name: 'Champagne Silk', colorHex: '#E6D2B5', isDefault: false },
      { id: 'ribbon-blush', name: 'Blush Organza', colorHex: '#F7D2CC', isDefault: false },
    ],
  });

  const [paymentConfig, setPaymentConfig] = useState({
    upi: { enabled: false, payeeName: '', upiId: '', qrImageUrl: '', isConfigured: false },
    razorpay: { enabled: false, keyId: null, isConfigured: false },
    cod: { enabled: false },
    whatsapp: { enabled: false, businessPhone: '' },
  });

  const [loading, setLoading] = useState(true);

  const fetchConfig = async () => {
    try {
      // 1. Fetch store settings
      const settingsRes = await fetch(apiUrl('/api/settings'));
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData.settings) {
          setSettings(settingsData.settings);
        }
      }

      // 2. Fetch payment config
      const paymentRes = await fetch(apiUrl('/api/payment/config'));
      if (paymentRes.ok) {
        const payData = await paymentRes.json();
        setPaymentConfig(payData);
      }
    } catch (err) {
      console.warn('Config fetch error, using default settings:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  return (
    <ConfigContext.Provider value={{ settings, paymentConfig, fetchConfig, loading }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
