import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Github, ExternalLink } from 'lucide-react';

const Portfolio = () => {
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        const res = await axios.get('/api/portfolio');
        setProjects(res.data);
      } catch (error) {
        console.error("Failed to fetch portfolio", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPortfolio();
  }, []);

  return (
    <div className="pt-32 pb-20 bg-slate-50 dark:bg-dark-300 min-h-screen transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
           <h1 className="text-4xl md:text-5xl font-bold mb-6">Notre Portfolio</h1>
           <p className="text-xl text-slate-600 dark:text-slate-400">
            Explorez nos projets récents et découvrez comment nous avons aidé des entreprises à transformer leur présence numérique.
           </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
             <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
             <p className="text-xl">Aucun projet trouvé pour le moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {projects.map((project) => (
              <div key={project.id} className="group flex flex-col bg-white dark:bg-dark-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 dark:border-slate-800">
                <div className="relative h-64 overflow-hidden">
                  <img 
                    src={project.image} 
                    alt={project.title} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute top-4 left-4 bg-white/90 dark:bg-dark-300/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700">
                    {project.techStack.split(',')[0] || 'Projet'}
                  </div>
                </div>
                
                <div className="p-8 flex flex-col flex-grow">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors">
                      {project.title}
                    </h3>
                    <div className="flex space-x-2 text-slate-400">
                      <button className="hover:text-primary transition-colors"><Github size={20} /></button>
                      <button className="hover:text-primary transition-colors"><ExternalLink size={20} /></button>
                    </div>
                  </div>
                  
                  <p className="text-slate-600 dark:text-slate-400 mb-6 flex-grow whitespace-pre-line">
                    {project.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-2 mt-auto">
                    {project.techStack.split(',').map((tech, idx) => (
                      <span key={idx} className="px-3 py-1 bg-slate-100 dark:bg-dark-100 text-slate-600 dark:text-slate-300 rounded-full text-xs font-medium">
                        {tech.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-20 text-center">
           <p className="text-lg text-slate-600 dark:text-slate-400 mb-6">Vous avez un projet en tête ?</p>
           <Link to="/request" className="btn px-8 py-4 text-lg">
             Travaillons Ensemble
           </Link>
        </div>
      </div>
    </div>
  );
};

export default Portfolio;
