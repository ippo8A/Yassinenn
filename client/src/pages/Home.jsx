import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code, Smartphone, Globe, CheckCircle2, MessageSquare, Star, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

const Home = () => {
  const scrollToServices = () => {
    document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <div className="flex flex-col min-h-screen">
      
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 z-0 bg-gradient-to-b from-primary/5 to-transparent dark:from-primary/10 dark:to-transparent"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-8"
          >
            Développez Votre Présence <br className="hidden md:block" />
            Numérique Avec <span className="text-primary">YacineTech</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-6 text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto mb-10"
          >
            Nous sommes une agence de développement web moderne, spécialisée dans la création de sites web de pointe, de boutiques e-commerce et d'applications mobiles haute performance conçues pour le succès de votre entreprise.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col sm:flex-row justify-center space-y-4 sm:space-y-0 sm:space-x-4"
          >
            <Link to="/request" className="btn text-lg px-8 py-4">
              Obtenir un Devis
            </Link>
            <Link to="/portfolio" className="btn-outline text-lg px-8 py-4">
              Voir Nos Réalisations
            </Link>
          </motion.div>
        </div>
        {/* Scroll Indicator */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.8 }}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center justify-center cursor-pointer group"
          onClick={scrollToServices}
        >
          <div className="w-10 h-14 border-2 border-primary/30 rounded-full flex justify-center items-start p-1 transition-colors group-hover:border-primary/60">
            <motion.div 
              animate={{ y: [0, 16, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
              className="w-1.5 h-3 bg-primary rounded-full mt-1"
            />
          </div>
          <p className="text-[10px] font-bold text-primary/70 uppercase tracking-widest mt-2 group-hover:text-primary transition-colors">Découvrir</p>
        </motion.div>
      </section>

      {/* Services Preview Section */}
      <section id="services-section" className="py-20 bg-white dark:bg-dark-200 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Nos Services Principaux</h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              Des solutions numériques complètes pour aider votre entreprise à prospérer dans l'écosystème en ligne moderne.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Service 1 */}
            <div className="card text-center group">
              <div className="w-16 h-16 mx-auto bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Globe size={32} />
              </div>
              <h3 className="text-xl font-bold mb-3">Sites d'Entreprise</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Des sites professionnels et optimisés pour le référencement qui établissent la crédibilité de votre marque et génèrent des prospects.
              </p>
              <Link to="/services" className="text-primary font-medium flex items-center justify-center group-hover:underline">
                En savoir plus <ArrowRight size={16} className="ml-2" />
              </Link>
            </div>
            
            {/* Service 2 */}
            <div className="card text-center group">
              <div className="w-16 h-16 mx-auto bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Smartphone size={32} />
              </div>
              <h3 className="text-xl font-bold mb-3">Applications Mobiles</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Des applications mobiles natives et multi-plateformes offrant des expériences utilisateur fluides sur tous les appareils.
              </p>
              <Link to="/services" className="text-primary font-medium flex items-center justify-center group-hover:underline">
                En savoir plus <ArrowRight size={16} className="ml-2" />
              </Link>
            </div>
            
            {/* Service 3 */}
            <div className="card text-center group">
              <div className="w-16 h-16 mx-auto bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Code size={32} />
              </div>
              <h3 className="text-xl font-bold mb-3">Boutiques E-Commerce</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Des boutiques en ligne évolutives avec intégration de paiements sécurisés et tunnels de conversion optimisés.
              </p>
              <Link to="/services" className="text-primary font-medium flex items-center justify-center group-hover:underline">
                En savoir plus <ArrowRight size={16} className="ml-2" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Portfolio Preview Section */}
      <section className="py-20 bg-slate-50 dark:bg-dark-300 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Projets en Vedette</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl">
                Une sélection de nos récents travaux délivrant l'excellence numérique.
              </p>
            </div>
            <Link to="/portfolio" className="hidden md:flex items-center text-primary font-medium hover:underline mt-4 md:mt-0">
              Voir Tous Les Projets <ArrowRight size={16} className="ml-2" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Project 1 Placeholder */}
            <div className="group rounded-2xl overflow-hidden relative shadow-lg">
              <div className="h-80 bg-slate-200 dark:bg-slate-800 w-full transition-transform duration-500 group-hover:scale-105 flex items-center justify-center">
                <span className="text-slate-400">Espace Image Projet</span>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-8">
                <div className="flex space-x-2 mb-3">
                  <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs text-white font-medium">React</span>
                  <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs text-white font-medium">Node.js</span>
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Application E-Commerce Moderne</h3>
                <p className="text-white/80 line-clamp-2">Une vitrine numérique complète avec paiement intégré et gestion des stocks en temps réel.</p>
              </div>
            </div>
            
            {/* Project 2 Placeholder */}
            <div className="group rounded-2xl overflow-hidden relative shadow-lg">
              <div className="h-80 bg-slate-200 dark:bg-slate-800 w-full transition-transform duration-500 group-hover:scale-105 flex items-center justify-center">
                 <span className="text-slate-400">Espace Image Projet</span>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-8">
                <div className="flex space-x-2 mb-3">
                  <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs text-white font-medium">Next.js</span>
                  <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs text-white font-medium">Tailwind</span>
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Plateforme Fintech d'Entreprise</h3>
                <p className="text-white/80 line-clamp-2">Une application web sécurisée et évolutive pour la visualisation et la gestion des données financières.</p>
              </div>
            </div>
          </div>
          
          <div className="mt-8 text-center md:hidden">
            <Link to="/portfolio" className="btn-outline">
              Voir Tous Les Projets
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white dark:bg-dark-200 transition-colors duration-200">
         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Ce Que Disent Nos Clients</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               {[1, 2, 3].map((item) => (
                 <div key={item} className="card">
                    <div className="flex text-amber-400 mb-4">
                      {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={18} fill="currentColor" />)}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 italic mb-6">
                      "YacineTech a complètement transformé notre présence en ligne. La nouvelle plateforme est ultra-rapide et notre taux de conversion a doublé depuis le lancement. Hautement recommandé !"
                    </p>
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xl font-bold text-slate-500">
                        {['JD', 'AS', 'MK'][item-1]}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">John Doe</h4>
                        <p className="text-sm text-slate-500">PDG, TechStartup</p>
                      </div>
                    </div>
                 </div>
               ))}
            </div>
         </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 relative overflow-hidden bg-slate-900 dark:bg-slate-950">
        <div className="absolute inset-0 bg-primary/20"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">Prêt à donner vie à votre vision ?</h2>
          <p className="text-xl text-slate-300 mb-10">
            Discutons de la manière dont YacineTech peut vous aider à créer le produit numérique parfait pour votre entreprise.
          </p>
          <Link to="/request" className="btn lg:text-lg px-8 py-4 w-full sm:w-auto shadow-[0_0_20px_rgba(59,130,246,0.5)]">
            Démarrez Votre Projet Aujourd'hui
          </Link>
        </div>
      </section>
      
    </div>
  );
};

export default Home;
