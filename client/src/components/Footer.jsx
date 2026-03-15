import React from 'react';
import { Link } from 'react-router-dom';
import { Code2, Github, Twitter, Linkedin, Mail, Phone, MapPin, MessageCircle } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-white dark:bg-dark-200 border-t border-slate-200 dark:border-slate-800 pt-16 pb-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-1">
            <Link to="/" className="flex items-center space-x-2 mb-4">
              <span className="bg-primary text-white p-1.5 rounded-lg">
                <Code2 size={20} />
              </span>
              <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">YacineTech</span>
            </Link>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 leading-relaxed">
              Nous concevons des applications web et mobiles évolutives et ultra-performantes, adaptées à vos besoins commerciaux. Améliorez votre présence numérique dès aujourd'hui.
            </p>
            <div className="flex space-x-4 text-slate-400 hover:text-primary dark:text-slate-500">
              <a href="#" className="hover:text-primary transition-colors"><Twitter size={20} /></a>
              <a href="#" className="hover:text-primary transition-colors"><Linkedin size={20} /></a>
              <a href="#" className="hover:text-primary transition-colors"><Github size={20} /></a>
            </div>
          </div>

          <div>
            <h3 className="text-slate-900 dark:text-white font-semibold mb-4 text-sm uppercase tracking-wider">Services</h3>
            <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
              <li><Link to="/services" className="hover:text-primary transition-colors">Sites Vitrines</Link></li>
              <li><Link to="/services" className="hover:text-primary transition-colors">Boutiques E-commerce</Link></li>
              <li><Link to="/services" className="hover:text-primary transition-colors">Sites d'Entreprise</Link></li>
              <li><Link to="/services" className="hover:text-primary transition-colors">Applications Mobiles</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-slate-900 dark:text-white font-semibold mb-4 text-sm uppercase tracking-wider">Entreprise</h3>
            <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
              <li><Link to="/portfolio" className="hover:text-primary transition-colors">Nos Réalisations</Link></li>
              <li><Link to="/project-status" className="hover:text-primary transition-colors">Suivi de Projet</Link></li>
              <li><Link to="/contact" className="hover:text-primary transition-colors">Nous Contacter</Link></li>
              <li><Link to="/request" className="hover:text-primary transition-colors">Demander un Devis</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-slate-900 dark:text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contactez-nous</h3>
            <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
              <li className="flex items-start space-x-3">
                <Mail size={18} className="text-primary mt-0.5" />
                <a href="mailto:yacinetech@gmail.com" className="hover:text-primary transition-colors">yacinetech@gmail.com</a>
              </li>
              <li className="flex items-start space-x-3">
                <MessageCircle size={18} className="text-green-500 mt-0.5" />
                <a href="https://wa.me/212711276500" target="_blank" rel="noopener noreferrer" className="hover:text-green-500 font-bold transition-colors">
                  WhatsApp (+212 711276500)
                </a>
              </li>
              <li className="flex items-start space-x-3">
                <Phone size={18} className="text-primary mt-0.5" />
                <span>+212 711276500</span>
              </li>
              <li className="flex items-start space-x-3">
                <MapPin size={18} className="text-primary mt-0.5" />
                <span>Casablanca, Maroc<br/>Télétravail Mondial</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-slate-500 dark:text-slate-500 text-sm mb-4 md:mb-0">
            &copy; {new Date().getFullYear()} YacineTech. Tous droits réservés.
          </p>
          <div className="flex space-x-6 text-sm text-slate-500 dark:text-slate-500">
            <Link to="#" className="hover:text-primary transition-colors">Politique de confidentialité</Link>
            <Link to="#" className="hover:text-primary transition-colors">Conditions d'utilisation</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
