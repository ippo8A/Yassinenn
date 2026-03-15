import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Monitor, ShoppingCart, Briefcase, Layout, Smartphone, PenTool, CheckCircle } from 'lucide-react';

const Services = () => {
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // MVP mapping: Since we don't store icons/features in DB yet, we'll assign some default aesthetics
  const getIcon = (title) => {
    const t = title.toLowerCase();
    if (t.includes('e-commerce') || t.includes('boutique')) return <ShoppingCart size={32} />;
    if (t.includes('entreprise') || t.includes('business')) return <Briefcase size={32} />;
    if (t.includes('mobile') || t.includes('app')) return <Smartphone size={32} />;
    if (t.includes('maintenance')) return <PenTool size={32} />;
    if (t.includes('landing')) return <Layout size={32} />;
    return <Monitor size={32} />;
  };

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await axios.get('/api/services');
        setServices(res.data);
      } catch (error) {
        console.error("Failed to fetch services", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchServices();
  }, []);

  return (
    <div className="pt-32 pb-20 bg-slate-50 dark:bg-dark-300 min-h-screen transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Nos Services et Tarifs</h1>
          <p className="text-xl text-slate-600 dark:text-slate-400">
            Nous offrons une tarification transparente et des solutions complètes adaptées à vos besoins commerciaux uniques.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
             <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
             <p className="text-xl">Aucun service n'est disponible pour le moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service) => (
              <div key={service.id} className="card flex flex-col h-full border-t-4 border-t-primary hover:-translate-y-1 transition-transform duration-300">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="p-3 bg-primary/10 text-primary rounded-xl">
                    {getIcon(service.title)}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{service.title}</h3>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-6 flex-grow whitespace-pre-line">{service.description}</p>
                
                <div className="mt-auto pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-sm text-slate-500 block">À partir de</span>
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">{service.startingPrice} DH</span>
                  </div>
                  <Link to={`/request?service=${encodeURIComponent(service.title)}`} className="btn px-4 py-2 text-sm">
                    Commander
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Services;
