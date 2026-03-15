import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { Send, CheckCircle } from 'lucide-react';

const RequestProject = () => {
  const location = useLocation();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    projectType: '',
    budget: '',
    deadline: '',
    description: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const serviceParam = params.get('service');
    if (serviceParam) {
      setFormData(prev => ({ ...prev, projectType: serviceParam }));
    }
  }, [location]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      await axios.post('/api/requests', formData);
      setIsSuccess(true);
      setFormData({ name: '', email: '', projectType: '', budget: '', deadline: '', description: '' });
      setTimeout(() => setIsSuccess(false), 5000);
    } catch (error) {
      console.error('Error submitting form', error);
      alert('Failed to submit request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-32 pb-20 bg-slate-50 dark:bg-dark-300 min-h-screen transition-colors duration-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Démarrez Votre Projet</h1>
          <p className="text-xl text-slate-600 dark:text-slate-400">
            Remplissez le formulaire ci-dessous avec les détails de votre projet, et notre équipe vous recontactera avec une proposition et un devis personnalisés dans les 24 heures.
          </p>
        </div>

        <div className="card max-w-3xl mx-auto border-t-4 border-t-primary">
          {isSuccess ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle size={40} />
              </div>
              <h2 className="text-2xl font-bold mb-4">Demande Envoyée Avec Succès !</h2>
              <p className="text-slate-600 dark:text-slate-400">
                Merci de nous avoir contactés. Nous avons bien reçu votre demande de projet et nous vous contacterons sous peu.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Nom Complet</label>
                  <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} required className="input" placeholder="Jean Dupont" />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Adresse Email</label>
                  <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} required className="input" placeholder="jean@exemple.com" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="projectType" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Type de Projet</label>
                  <select id="projectType" name="projectType" value={formData.projectType} onChange={handleChange} required className="input appearance-none bg-white dark:bg-dark-100">
                    <option value="" disabled>Sélectionnez un service</option>
                    <option value="Développement de Site Vitrine">Site Vitrine</option>
                    <option value="Développement de Boutique E-commerce">Boutique E-commerce</option>
                    <option value="Site d'Entreprise">Site d'Entreprise</option>
                    <option value="Page de Destination (Landing Page)">Page de Destination</option>
                    <option value="Application Mobile">Application Mobile</option>
                    <option value="Maintenance de Site Web">Maintenance de Site</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="budget" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Budget Estimé</label>
                  <select id="budget" name="budget" value={formData.budget} onChange={handleChange} required className="input appearance-none bg-white dark:bg-dark-100">
                    <option value="" disabled>Sélectionnez une fourchette</option>
                    <option value="Moins de 10 000 DH">Moins de 10 000 DH</option>
                    <option value="10 000 DH - 30 000 DH">10 000 DH - 30 000 DH</option>
                    <option value="30 000 DH - 50 000 DH">30 000 DH - 50 000 DH</option>
                    <option value="50 000 DH - 100 000 DH">50 000 DH - 100 000 DH</option>
                    <option value="100 000 DH +">Plus de 100 000 DH</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="deadline" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Date Échéance Souhaitée</label>
                <input type="date" id="deadline" name="deadline" value={formData.deadline} onChange={handleChange} required className="input block w-full" />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Modèle de Projet</label>
                <textarea id="description" name="description" value={formData.description} onChange={handleChange} required rows={5} className="input resize-none" placeholder="Parlez-nous des objectifs de votre projet, des fonctionnalités requises et de toute exigence spécifique..."></textarea>
              </div>

              <button type="submit" disabled={isSubmitting} className="btn w-full text-lg py-4 flex justify-center items-center h-14">
                {isSubmitting ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>Envoyer la Demande <Send size={20} className="ml-2" /></>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default RequestProject;
