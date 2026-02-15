import React from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';

const gradientAnimation = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

const MainMenuContainer = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(-45deg, #0f172a, #1e293b, #312e81, #1e1b4b);
  background-size: 400% 400%;
  animation: ${gradientAnimation} 15s ease infinite;
  position: relative;
  overflow: hidden;
`;

const BackgroundPattern = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.1) 0%, transparent 50%),
    radial-gradient(circle at 80% 80%, rgba(139, 92, 246, 0.1) 0%, transparent 50%),
    radial-gradient(circle at 40% 20%, rgba(16, 185, 129, 0.05) 0%, transparent 50%);
`;

const Content = styled.div`
  position: relative;
  z-index: 10;
  text-align: center;
  padding: 40px;
`;

const Logo = styled.div`
  margin-bottom: 48px;
  
  h1 {
    font-size: 72px;
    font-weight: 900;
    background: linear-gradient(135deg, #60a5fa, #a78bfa, #34d399);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 16px;
    letter-spacing: -2px;
  }
  
  .subtitle {
    font-size: 24px;
    color: rgba(255, 255, 255, 0.7);
    font-weight: 300;
  }
  
  .tagline {
    font-size: 14px;
    color: rgba(255, 255, 255, 0.5);
    margin-top: 8px;
    text-transform: uppercase;
    letter-spacing: 4px;
  }
`;

const MenuOptions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 400px;
  margin: 0 auto;
`;

const MenuButton = styled.button`
  padding: 20px 40px;
  font-size: 18px;
  font-weight: 600;
  border: none;
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  
  &.primary {
    background: linear-gradient(135deg, #3b82f6, #8b5cf6);
    color: white;
    box-shadow: 0 10px 40px rgba(59, 130, 246, 0.3);
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 20px 60px rgba(59, 130, 246, 0.4);
    }
  }
  
  &.secondary {
    background: rgba(255, 255, 255, 0.1);
    color: white;
    border: 1px solid rgba(255, 255, 255, 0.2);
    backdrop-filter: blur(10px);
    
    &:hover {
      background: rgba(255, 255, 255, 0.2);
      transform: translateY(-2px);
    }
  }
  
  &:active {
    transform: translateY(0);
  }
`;

const Features = styled.div`
  display: flex;
  justify-content: center;
  gap: 48px;
  margin-top: 64px;
  padding: 32px;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const Feature = styled.div`
  text-align: center;
  
  .icon {
    font-size: 32px;
    margin-bottom: 8px;
  }
  
  .title {
    font-size: 16px;
    font-weight: 600;
    color: white;
    margin-bottom: 4px;
  }
  
  .desc {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.6);
  }
`;

const Version = styled.div`
  position: absolute;
  bottom: 24px;
  right: 24px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
`;

const MainMenu: React.FC = () => {
  const navigate = useNavigate();
  
  return (
    <MainMenuContainer>
      <BackgroundPattern />
      <Content>
        <Logo>
          <h1>FM PRO</h1>
          <div className="subtitle">Football Manager Web Edition</div>
          <div className="tagline">The Beautiful Game</div>
        </Logo>
        
        <MenuOptions>
          <MenuButton className="primary" onClick={() => navigate('/select-club')}>
            🎮 Start New Career
          </MenuButton>
          <MenuButton className="secondary" onClick={() => navigate('/dashboard')}>
            📂 Continue Game
          </MenuButton>
          <MenuButton className="secondary">
            ⚙️ Settings
          </MenuButton>
        </MenuOptions>
        
        <Features>
          <Feature>
            <div className="icon">⚽</div>
            <div className="title">Match Engine</div>
            <div className="desc">Realistic simulation</div>
          </Feature>
          <Feature>
            <div className="icon">📊</div>
            <div className="title">Deep Tactics</div>
            <div className="desc">Control every aspect</div>
          </Feature>
          <Feature>
            <div className="icon">💰</div>
            <div className="title">Transfer Market</div>
            <div className="desc">Buy & sell players</div>
          </Feature>
          <Feature>
            <div className="icon">🏆</div>
            <div className="title">Competitions</div>
            <div className="desc">Win trophies</div>
          </Feature>
        </Features>
      </Content>
      
      <Version>v1.0.0 - Built with React & TypeScript</Version>
    </MainMenuContainer>
  );
};

export default MainMenu;
