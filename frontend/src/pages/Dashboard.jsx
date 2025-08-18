import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

// Dashboard sections configuration
const sections = [
  {
    id: 'denovo',
    title: 'De-novo Drug Design',
    description: 'DRL-powered de novo molecule generation for targeted properties.',
    action: '/use-model',
    button: 'Use Model',
  },
  {
    id: 'chembert',
    title: 'Ligand prediction - chembert',
    description: 'Chemical property prediction with a transformer-based model.',
    action: '/chembert',
    button: 'Go to ChemBERT',
  },
  {
    id: 'protein',
    title: '3D protein visualisation',
    description: '3D protein visualization & structure prediction.',
    action: '/proteinpredictor',
    button: 'Launch ProteinVision',
  },
  {
    id: 'ctscan',
    title: 'Tumor discovery on ct scan',
    description: 'AI-driven tumor detection in CT images.',
    action: '/ctimage',
    button: 'Analyze CT',
  },
  {
    id: 'ctscan',
    title: 'ddd',
    description: 'AI-driven tumor detection in CT images.',
    action: '/Visualization',
    button: 'Analyze CT',
  },
  {
    id: 'smiles',
    title: 'Protein → SMILES Converter',
    description: 'Convert protein sequences to SMILES notation.',
    action: '/ProteinToSmilesConverter',
    button: 'Convert',
  },
  {
    id: 'autodock',
    title: 'AutoDocking visualisation',
    description: 'Automated molecular docking visualization.',
    action: '/AutoDocking',
    button: 'Dock Now',
  },
  {
    id: 'vit',
    title: 'Active inactive ligand identification',
    description: 'Vision Transformer for ligand activity classification.',
    action: '/Vit',
    button: 'Run ViT',
  },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const refs = useRef({});
  const [activeSection, setActiveSection] = useState('');

  // Scroll to section with offset
  const scrollTo = (id) => {
    const element = refs.current[id];
    if (element) {
      const offset = 100; // Adjust this value for desired offset from top
      const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({
        top: elementPosition - offset,
        behavior: 'smooth',
      });
      setActiveSection(id);
    }
  };

  // Navigate to route
  const handleClick = (path) => navigate(path);

  // Heights for offset calculations
  const NAVBAR_HEIGHT = 20;
  const SUBNAV_HEIGHT = 50;

  // Set up Intersection Observer to detect visible section
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        root: null,
        rootMargin: `-${NAVBAR_HEIGHT + SUBNAV_HEIGHT + 50}px 0px -50% 0px`,
        threshold: 0.3,
      }
    );

    Object.keys(refs.current).forEach((id) => {
      if (refs.current[id]) {
        observer.observe(refs.current[id]);
      }
    });

    return () => {
      Object.keys(refs.current).forEach((id) => {
        if (refs.current[id]) {
          observer.unobserve(refs.current[id]);
        }
      });
    };
  }, []);

  // Inline styles
  const styles = {
    page: {
      background: 'linear-gradient(135deg, #c3e2ff 0%, #f0d4ff 50%, #ffd4d4 100%)',
      color: '#1f2937',
      fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
      lineHeight: '1.7',
      paddingTop: `${NAVBAR_HEIGHT + SUBNAV_HEIGHT}px`,
      boxSizing: 'border-box',
      minHeight: '100vh',
      overflowX: 'hidden',
    },
    hero: {
      padding: '4rem 1rem',
      textAlign: 'center',
      background: 'rgba(255, 255, 255, 0.15)',
      backdropFilter: 'blur(12px)',
      borderRadius: '16px',
      margin: '2.5rem 1rem',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
      border: '1px solid rgba(255, 255, 255, 0.2)',
    },
    title: {
      margin: 0,
      fontSize: '3rem',
      fontWeight: 800,
      background: 'linear-gradient(90deg, #3b82f6 0%, #9333ea 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      letterSpacing: '-0.02em',
    },
    subtitle: {
      marginTop: '1rem',
      fontSize: '1.25rem',
      color: '#6b7280',
      maxWidth: '700px',
      margin: '1rem auto',
      fontWeight: 300,
    },
    nav: {
      display: 'flex',
      justifyContent: 'center',
      gap: '2rem',
      padding: '1.25rem',
      background: 'rgba(255, 255, 255, 0.2)',
      backdropFilter: 'blur(10px)',
      position: 'sticky',
      top: NAVBAR_HEIGHT,
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)',
      zIndex: 10,
      borderRadius: '12px',
      margin: '0 1.5rem',
      border: '1px solid rgba(255, 255, 255, 0.2)',
    },
    navLink: (isActive) => ({
      cursor: 'pointer',
      fontSize: '1rem',
      fontWeight: 600,
      color: isActive ? '#9333ea' : '#3b82f6',
      position: 'relative',
      transition: 'color 0.3s ease, transform 0.2s ease',
      ':hover': {
        color: '#9333ea',
        transform: 'translateY(-2px)',
      },
      '::after': isActive
        ? {
            content: '""',
            position: 'absolute',
            bottom: '-6px',
            left: 0,
            width: '100%',
            height: '3px',
            background: 'linear-gradient(90deg, #3b82f6, #9333ea)',
            borderRadius: '3px',
          }
        : {},
    }),
    section: (isActive) => ({
      maxWidth: '1000px',
      margin: '2.5rem auto',
      padding: '2rem',
      background: 'rgba(255, 255, 255, 0.25)',
      backdropFilter: 'blur(12px)',
      borderRadius: '16px',
      boxShadow: isActive
        ? '0 8px 32px rgba(59, 130, 246, 0.3)'
        : '0 6px 20px rgba(0, 0, 0, 0.1)',
      border: isActive
        ? '2px solid #9333ea'
        : '1px solid rgba(255, 255, 255, 0.2)',
      transition: 'transform 0.4s ease, box-shadow 0.4s ease, border 0.3s ease',
      transform: isActive ? 'translateY(-8px) scale(1.02)' : 'translateY(0)',
      ':hover': {
        transform: 'translateY(-8px)',
        boxShadow: '0 10px 24px rgba(59, 130, 246, 0.25)',
      },
      animation: 'fadeIn 0.5s ease-out',
    }),
    sectionHeader: {
      margin: '0 0 1rem',
      fontSize: '1.75rem',
      fontWeight: 700,
      color: '#1f2937',
      letterSpacing: '-0.01em',
    },
    sectionText: {
      margin: '0 0 1.5rem',
      fontSize: '1.1rem',
      color: '#4b5563',
      fontWeight: 400,
    },
    button: {
      padding: '0.9rem 2rem',
      fontSize: '1rem',
      fontWeight: 600,
      background: 'linear-gradient(90deg, #3b82f6 0%, #9333ea 100%)',
      color: '#fff',
      border: 'none',
      borderRadius: '10px',
      cursor: 'pointer',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      boxShadow: '0 4px 14px rgba(59, 130, 246, 0.3)',
      ':hover': {
        transform: 'scale(1.08)',
        boxShadow: '0 6px 20px rgba(59, 130, 246, 0.5)',
      },
    },
  };

  // Keyframes for animation
  const keyframes = `
    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `;

  return (
    <>
      <style>{keyframes}</style>
      <div style={styles.page}>
        <Navbar />

        {/* Secondary navigation */}
        <nav style={styles.nav}>
          {sections.map((sec) => (
            <span
              key={sec.id}
              style={styles.navLink(activeSection === sec.id)}
              onClick={() => scrollTo(sec.id)}
            >
              {sec.title}
            </span>
          ))}
        </nav>

        {/* Hero header */}
        <header style={styles.hero}>
          <h1 style={styles.title}>PharmaBotAI Dashboard</h1>
          <p style={styles.subtitle}>Explore cutting-edge AI tools for drug discovery</p>
        </header>

        {/* Sections */}
        {sections.map((sec) => (
          <section
            key={sec.id}
            id={sec.id}
            ref={(el) => (refs.current[sec.id] = el)}
            style={styles.section(activeSection === sec.id)}
          >
            <h2 style={styles.sectionHeader}>{sec.title}</h2>
            <p style={styles.sectionText}>{sec.description}</p>
            <button
              style={styles.button}
              onClick={() => handleClick(sec.action)}
            >
              {sec.button}
            </button>
          </section>
        ))}
      </div>
    </>
  );
};

export default Dashboard;