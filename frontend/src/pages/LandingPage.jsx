import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  // Animations
  const pulseKeyframes = `
    @keyframes pulse {
      0%, 100% {
        transform: translate(-50%, -50%) scale(1);
        box-shadow: 0 0 35px rgba(163, 203, 255, 0.3);
      }
      50% {
        transform: translate(-50%, -50%) scale(1.05);
        box-shadow: 0 0 50px rgba(100, 181, 246, 0.4);
      }
    }
  `;

  const rotateKeyframes = `
    @keyframes rotate {
      0% { transform: translate(-50%, -50%) rotate(0deg); }
      100% { transform: translate(-50%, -50%) rotate(360deg); }
    }
  `;

  const glowKeyframes = `
    @keyframes glow {
      0% { box-shadow: 0 0 12px currentColor; }
      100% { box-shadow: 0 0 25px currentColor; }
    }
  `;

  const titleGradientKeyframes = `
    @keyframes titleGradient {
      0%, 100% { background-position: 10% 50%; }
      50% { background-position: 100% 50%; }
    }
  `;

  const fadeInKeyframes = `
    @keyframes fadeIn {
      0% { opacity: 0; transform: translateY(-20px); }
      100% { opacity: 1; transform: translateY(0); }
    }
  `;

  const fadeInUpKeyframes = `
    @keyframes fadeInUp {
      0% { opacity: 0; transform: translateY(20px); }
      100% { opacity: 1; transform: translateY(0); }
    }
  `;

  const injectKeyframes = () => (
    <style>
      {`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&family=Montserrat:wght@300;400;600;700&display=swap');
        ${pulseKeyframes}
        ${rotateKeyframes}
        ${glowKeyframes}
        ${titleGradientKeyframes}
        ${fadeInKeyframes}
        ${fadeInUpKeyframes}
        
       body {
  margin: 0;
  padding: 0;
  background: linear-gradient(135deg, #60a5fa 0%, #f8fafc 100%);
  color: #0f172a;
  font-family: 'Montserrat', sans-serif;
  overflow-x: hidden;
}
      `}
    </style>
  );

  // Color variables
  const colors = {
    primaryColor: '#3b82f6',
    secondaryColor: '#60a5fa',
    accentColor1: '#ef4444',
    accentColor2: '#f59e0b',
    accentColor3: '#10b981',
    accentColor4: '#8b5cf6',
    accentColor5: '#ec4899',
    bgDark: '#1e293b',    // Darker slate color for light text
    bgMedium: '#f8fafc',  // Light background for dark/medium text
    bgLight: '#ffffff',   // Pure white for medium text sections
    textLight: '#f8fafc',
    textMedium: '#64748b',
    textDark: '#0f172a',
  };

  // Main container
  const pageContainerStyle = {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
    width: '100%',
    position: 'relative',
    overflow: 'visible',
  };

  // Content container
  const containerStyle = {
    display: 'flex',
    minHeight: '100vh',
    width: '100%',
    padding: '0 5%',
    justifyContent: 'center',
    alignItems: 'center',
    fontFamily: "'Montserrat', sans-serif",
    position: 'relative',
    zIndex: 2,
  };

  // Atom container
  const atomContainerStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
    overflow: 'visible',
    opacity: 1,
    pointerEvents: 'none',
  };

  // Atom styles
  const atomStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '180vh',
    height: '180vh',
  };

  const nucleusStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '70px',
    height: '70px',
    background: `radial-gradient(circle, ${colors.primaryColor}, ${colors.secondaryColor})`,
    borderRadius: '50%',
    boxShadow: '0 0 35px rgba(59, 130, 246, 0.2)',
    animation: 'pulse 4s infinite ease-in-out',
  };

  // Orbit styles
  const orbitBaseStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    borderRadius: '50%',
    border: '1px solid rgba(59, 130, 246, 0.1)',
    boxShadow: '0 0 10px rgba(59, 130, 246, 0.05)',
  };

  const orbit2Style = { ...orbitBaseStyle, width: '180px', height: '180px', animation: 'rotate 8s linear infinite' };
  const orbit3Style = { ...orbitBaseStyle, width: '300px', height: '300px', animation: 'rotate 12s linear infinite', transform: 'translate(-50%, -50%) rotate(60deg)' };
  const orbit4Style = { ...orbitBaseStyle, width: '450px', height: '450px', animation: 'rotate 16s linear infinite', transform: 'translate(-50%, -50%) rotate(30deg)' };
  const orbit5Style = { ...orbitBaseStyle, width: '600px', height: '600px', animation: 'rotate 20s linear infinite', transform: 'translate(-50%, -50%) rotate(45deg)' };
  const orbit6Style = { ...orbitBaseStyle, width: '750px', height: '750px', animation: 'rotate 24s linear infinite', transform: 'translate(-50%, -50%) rotate(15deg)' };
  const orbit7Style = { ...orbitBaseStyle, width: '900px', height: '900px', animation: 'rotate 28s linear infinite', transform: 'translate(-50%, -50%) rotate(75deg)' };

  // Electron styles
  const electronBaseStyle = {
    position: 'absolute',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    boxShadow: '0 0 12px currentColor',
    animation: 'glow 3s infinite alternate',
    top: '-8px',
    left: 'calc(50% - 8px)',
  };

  const electron2Style = { ...electronBaseStyle, backgroundColor: colors.accentColor1, color: colors.accentColor1 };
  const electron3Style = { ...electronBaseStyle, backgroundColor: colors.accentColor2, color: colors.accentColor2 };
  const electron4Style = { ...electronBaseStyle, backgroundColor: colors.accentColor3, color: colors.accentColor3 };
  const electron5Style = { ...electronBaseStyle, backgroundColor: colors.accentColor4, color: colors.accentColor4 };
  const electron6Style = { ...electronBaseStyle, backgroundColor: colors.accentColor5, color: colors.accentColor5 };
  const electron7Style = { ...electronBaseStyle, backgroundColor: colors.primaryColor, color: colors.primaryColor };

  // Content area without box overlay
  const contentAreaStyle = {
    maxWidth: '800px',
    width: '100%',
    zIndex: 2,
    marginTop: '50px',
    position: 'relative',
  };

  // Content styles
  const leftSectionStyle = {
    flex: 1,
    maxWidth: '700px',
    padding: '40px 0',
  };

  const titleStyle = {
    fontFamily: "'Outfit', sans-serif",
    fontSize: '4rem',
    fontWeight: 600,
    marginBottom: '40px',
    lineHeight: 1.1,
    letterSpacing: '-1px',
    background: `linear-gradient(to right, ${colors.primaryColor}, #60a5fa)`,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
    animation: 'titleGradient 8s ease infinite, fadeIn 1s ease-in-out',
    textShadow: '0 5px 15px rgba(59, 130, 246, 0.2)',
    maxWidth: '100%',
    wordBreak: 'break-word',
    position: 'relative',
    zIndex: 5,
  };

  const paragraphStyle = {
    fontSize: '1.25rem',
    fontWeight: 400,
    marginBottom: '50px',
    color: colors.textDark,
    lineHeight: 1.7,
    maxWidth: '100%',
    animation: 'fadeIn 1.5s ease-in-out',
    position: 'relative',
    zIndex: 5,
    textShadow: '0 1px 2px rgba(255, 255, 255, 0.8)',
  };

  // Button styles
  const buttonContainerStyle = {
    display: 'flex',
    gap: '30px',
    marginBottom: '60px',
  };

  const buttonBaseStyle = {
    padding: '14px 28px',
    borderRadius: '50px',
    cursor: 'pointer',
    textDecoration: 'none',
    fontSize: '1rem',
    fontWeight: 600,
    border: 'none',
    transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    minWidth: '140px',
    textAlign: 'center',
    letterSpacing: '0.5px',
    position: 'relative',
    overflow: 'hidden',
    animation: 'fadeIn 2s ease-in-out',
  };

  const primaryButtonStyle = {
    ...buttonBaseStyle,
    background: `linear-gradient(45deg, ${colors.primaryColor}, ${colors.secondaryColor})`,
    color: colors.textLight,
    boxShadow: '0 8px 20px -5px rgba(59, 130, 246, 0.3)',
  };

  const secondaryButtonStyle = {
    ...buttonBaseStyle,
    background: 'transparent',
    border: `2px solid ${colors.primaryColor}`,
    color: colors.primaryColor,
    boxShadow: '0 8px 20px -5px rgba(59, 130, 246, 0.1)',
  };

  // Feature cards
  const featuresSectionStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '20px',
    animation: 'fadeInUp 2s ease-in-out',
  };

  const featureCardStyle = {
    background: 'rgba(255, 255, 255, 0.6)',
    backdropFilter: 'blur(8px)',
    padding: '24px',
    borderRadius: '12px',
    border: '1px solid rgba(203, 213, 225, 0.2)',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
    transition: 'all 0.3s ease',
    position: 'relative',
    zIndex: 5,
  };

  // Responsive styles
  const getResponsiveStyles = () => {
    const width = window.innerWidth;
    
    if (width <= 480) {
      return {
        contentArea: { marginTop: '30px' },
        title: { fontSize: '2.5rem' },
        paragraph: { fontSize: '1rem' },
        buttonContainer: { flexDirection: 'column', gap: '15px' },
        featuresSection: { gridTemplateColumns: '1fr' }
      };
    } else if (width <= 768) {
      return {
        contentArea: { marginTop: '40px' },
        title: { fontSize: '3rem' },
        paragraph: { fontSize: '1.1rem' },
        featuresSection: { gridTemplateColumns: 'repeat(2, 1fr)' }
      };
    } else if (width <= 1024) {
      return {
        title: { fontSize: '3.5rem' },
        featuresSection: { gridTemplateColumns: 'repeat(3, 1fr)' }
      };
    }
    return {};
  };

  // Event handlers
  const handleButtonHover = (e) => {
    e.currentTarget.style.transform = 'translateY(-5px)';
    e.currentTarget.style.boxShadow = e.currentTarget.style.background === 'transparent' 
      ? '0 12px 25px -5px rgba(59, 130, 246, 0.2)' 
      : '0 12px 25px -5px rgba(59, 130, 246, 0.4)';
  };

  const handleButtonLeave = (e) => {
    e.currentTarget.style.transform = '';
    e.currentTarget.style.boxShadow = e.currentTarget.style.background === 'transparent' 
      ? '0 8px 20px -5px rgba(59, 130, 246, 0.1)' 
      : '0 8px 20px -5px rgba(59, 130, 246, 0.3)';
  };

  const handleFeatureCardHover = (e) => {
    e.currentTarget.style.transform = 'translateY(-5px)';
    e.currentTarget.style.boxShadow = '0 6px 12px rgba(0, 0, 0, 0.1)';
    e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.2)';
  };

  const handleFeatureCardLeave = (e) => {
    e.currentTarget.style.transform = '';
    e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)';
    e.currentTarget.style.borderColor = 'rgba(203, 213, 225, 0.2)';
  };

  // Apply responsive styles
  const responsiveStyles = typeof window !== 'undefined' ? getResponsiveStyles() : {};
  const finalStyles = {
    pageContainer: { ...pageContainerStyle },
    container: { ...containerStyle },
    atomContainer: { ...atomContainerStyle },
    contentArea: { ...contentAreaStyle, ...responsiveStyles.contentArea },
    title: { ...titleStyle, ...responsiveStyles.title },
    paragraph: { ...paragraphStyle, ...responsiveStyles.paragraph },
    buttonContainer: { ...buttonContainerStyle, ...responsiveStyles.buttonContainer },
    featuresSection: { ...featuresSectionStyle, ...responsiveStyles.featuresSection },
  };

  return (
    <>
      {injectKeyframes()}
      <div style={finalStyles.pageContainer}>
        {/* Atom Animation - Now positioned in the background across the entire page */}
        <div style={finalStyles.atomContainer}>
          <div style={atomStyle}>
            <div style={nucleusStyle}></div>
            {[orbit2Style, orbit3Style, orbit4Style, orbit5Style, orbit6Style, orbit7Style].map((orbit, index) => (
              <div key={index} style={orbit}>
                <div style={[
                  electron2Style,
                  electron3Style,
                  electron4Style,
                  electron5Style,
                  electron6Style,
                  electron7Style
                ][index]}></div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Content Container - Now on top of the animation with less transparency */}
        <div style={finalStyles.container}>
          <div style={finalStyles.contentArea}>
            <h1 style={finalStyles.title}>
              <span style={{ display: 'block' }}>PharmaBotAI</span>
              <span style={{ display: 'block' }}>Welcomes You</span>
            </h1>
            <p style={finalStyles.paragraph}>
              Innovating drug design and transforming brain tumor diagnosis with AI
            </p>
            <div style={finalStyles.buttonContainer}>
              <Link
                to="/login"
                style={secondaryButtonStyle}
                onMouseEnter={handleButtonHover}
                onMouseLeave={handleButtonLeave}
              >
                Login
              </Link>
              <Link
                to="/signup"
                style={primaryButtonStyle}
                onMouseEnter={handleButtonHover}
                onMouseLeave={handleButtonLeave}
              >
                Sign Up
              </Link>
            </div>
            <div style={finalStyles.featuresSection}>
              {['Advanced Diagnostics', 'Drug Discovery', 'Personalized Medicine'].map((title, index) => (
                <div
                  key={index}
                  style={featureCardStyle}
                  onMouseEnter={handleFeatureCardHover}
                  onMouseLeave={handleFeatureCardLeave}
                >
                  <div style={{ fontSize: '1.75rem', marginBottom: '15px', color: colors[`accentColor${index + 1}`] }}>
                    <i className={`fas fa-${['brain', 'flask', 'dna'][index]}`}></i>
                  </div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '10px', color: colors.textDark }}>
                    {title}
                  </h3>
                  <p style={{ fontSize: '0.9rem', lineHeight: 1.5, color: colors.textMedium, fontWeight: 300 }}>
                    {[
                      'AI-powered analysis for accurate and early detection',
                      'Accelerating pharmaceutical research with ML algorithms',
                      'Customized treatment plans based on genetic profiles'
                    ][index]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LandingPage;