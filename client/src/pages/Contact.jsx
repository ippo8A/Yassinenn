import React from 'react';
import { Phone, MapPin, Twitter, Linkedin, Github, MessageCircle, Mail } from 'lucide-react';

const Contact = () => {
  const WHATSAPP_NUMBER = "212711276500";
  const PREFILLED_MESSAGE = "Bonjour YacineTech, je souhaite vous contacter au sujet de...";
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(PREFILLED_MESSAGE)}`;

  return (
    <div className="pt-32 pb-20 bg-slate-50 dark:bg-dark-300 min-h-screen transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Contactez-nous</h1>
          <p className="text-xl text-slate-600 dark:text-slate-400">
            Vous avez une question, un retour, ou souhaitez simplement nous dire bonjour ? Nous serions ravis d'échanger avec vous.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Information */}
          <div className="flex flex-col justify-center">
             <div className="mb-10">
                <h2 className="text-2xl font-bold mb-6">Informations de Contact</h2>
                <p className="text-slate-600 dark:text-slate-400 mb-8">
                  Notre équipe est disponible du Lundi au Vendredi de 9h00 à 18h00 (GMT). Nous répondons très rapidement via WhatsApp.
                </p>
                <ul className="space-y-6 text-slate-700 dark:text-slate-300">
                  <li className="flex items-start">
                    <div className="bg-primary/10 p-3 rounded-lg text-primary mr-4">
                      <Mail size={24} />
                    </div>
                    <div>
                      <span className="block font-semibold">Email</span>
                      <a href="mailto:yacinetech@gmail.com" className="hover:text-primary transition-colors">yacinetech@gmail.com</a>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="bg-green-100 p-3 rounded-lg text-green-600 mr-4">
                      <MessageCircle size={24} />
                    </div>
                    <div>
                      <span className="block font-semibold">WhatsApp</span>
                      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-green-600 font-bold transition-colors">
                        Discuter avec nous
                      </a>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="bg-primary/10 p-3 rounded-lg text-primary mr-4">
                      <Phone size={24} />
                    </div>
                    <div>
                      <span className="block font-semibold">Téléphone</span>
                      <a href="tel:+212711276500" className="hover:text-primary transition-colors">+212 711276500</a>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="bg-primary/10 p-3 rounded-lg text-primary mr-4">
                      <MapPin size={24} />
                    </div>
                    <div>
                      <span className="block font-semibold">Bureaux</span>
                      <span>Casablanca, Maroc<br/>Ouvert au Télétravail Mondial</span>
                    </div>
                  </li>
                </ul>
             </div>
             
             <div>
                <h3 className="text-lg font-bold mb-4">Suivez-nous</h3>
                <div className="flex space-x-4">
                  <a href="#" className="w-12 h-12 rounded-full bg-slate-200 dark:bg-dark-100 text-slate-600 dark:text-slate-400 flex items-center justify-center hover:bg-primary hover:text-white transition-all">
                    <Twitter size={20} />
                  </a>
                  <a href="#" className="w-12 h-12 rounded-full bg-slate-200 dark:bg-dark-100 text-slate-600 dark:text-slate-400 flex items-center justify-center hover:bg-primary hover:text-white transition-all">
                    <Linkedin size={20} />
                  </a>
                  <a href="#" className="w-12 h-12 rounded-full bg-slate-200 dark:bg-dark-100 text-slate-600 dark:text-slate-400 flex items-center justify-center hover:bg-primary hover:text-white transition-all">
                    <Github size={20} />
                  </a>
                </div>
             </div>
          </div>

          {/* WhatsApp Direct Link Card */}
          <div className="card flex flex-col justify-center items-center text-center p-12 border-2 border-green-500/20 bg-green-50/50 dark:bg-green-900/10 dark:border-green-500/10">
            <div className="w-24 h-24 bg-green-500 text-white rounded-full flex items-center justify-center mb-8 shadow-lg shadow-green-500/30">
              <MessageCircle size={48} />
            </div>
            <h3 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white">Discussion Rapide</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-sm">
              Le moyen le plus simple et le plus rapide de nous contacter est d'utiliser WhatsApp. Cliquez ci-dessous pour démarrer une conversation immédiatement.
            </p>
            <a 
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-8 rounded-xl shadow-lg shadow-green-500/30 transition-all flex items-center space-x-3 w-full justify-center text-lg"
            >
              <span>Discuter sur WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
