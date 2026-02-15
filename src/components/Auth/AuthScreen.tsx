import React, { useState } from 'react';
import styled from 'styled-components';
import { useAuthStore } from '../../store/authStore';

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
  padding: 24px;
`;

const AuthCard = styled.div`
  background: rgba(30, 41, 59, 0.8);
  border-radius: 24px;
  padding: 48px;
  width: 100%;
  max-width: 420px;
  border: 1px solid var(--fm-border);
  backdrop-filter: blur(10px);
`;

const Logo = styled.div`
  text-align: center;
  margin-bottom: 32px;
  
  h1 {
    font-size: 36px;
    font-weight: 900;
    background: linear-gradient(135deg, #60a5fa, #a78bfa, #34d399);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 8px;
  }
  
  p {
    color: var(--fm-text-secondary);
    font-size: 14px;
  }
`;

const Tabs = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  background: rgba(15, 23, 42, 0.5);
  padding: 4px;
  border-radius: 12px;
`;

const Tab = styled.button<{ active: boolean }>`
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.active ? '#3b82f6' : 'transparent'};
  color: white;
  
  &:hover {
    background: ${props => props.active ? '#2563eb' : 'rgba(255,255,255,0.1)'};
  }
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const InputGroup = styled.div`
  label {
    display: block;
    font-size: 13px;
    font-weight: 500;
    color: var(--fm-text-secondary);
    margin-bottom: 6px;
  }
  
  input {
    width: 100%;
    padding: 12px 16px;
    background: rgba(15, 23, 42, 0.8);
    border: 1px solid var(--fm-border);
    border-radius: 8px;
    color: white;
    font-size: 15px;
    
    &:focus {
      outline: none;
      border-color: #3b82f6;
    }
    
    &::placeholder {
      color: var(--fm-text-muted);
    }
  }
`;

const SubmitButton = styled.button`
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 8px;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 30px rgba(59, 130, 246, 0.3);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const ErrorMessage = styled.div`
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #f87171;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  text-align: center;
`;

interface AuthScreenProps {
  onAuthSuccess: () => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const { login, register, isLoading, error, clearError } = useAuthStore();
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    
    let success;
    if (activeTab === 'login') {
      success = await login(username, password);
    } else {
      success = await register(username, email, password);
    }
    
    if (success) {
      onAuthSuccess();
    }
  };
  
  return (
    <Container>
      <AuthCard>
        <Logo>
          <h1>FM PRO</h1>
          <p>Football Manager Web Edition</p>
        </Logo>
        
        <Tabs>
          <Tab 
            active={activeTab === 'login'} 
            onClick={() => { setActiveTab('login'); clearError(); }}
          >
            Sign In
          </Tab>
          <Tab 
            active={activeTab === 'register'} 
            onClick={() => { setActiveTab('register'); clearError(); }}
          >
            Create Account
          </Tab>
        </Tabs>
        
        {error && <ErrorMessage>{error}</ErrorMessage>}
        
        <Form onSubmit={handleSubmit}>
          <InputGroup>
            <label>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />
          </InputGroup>
          
          {activeTab === 'register' && (
            <InputGroup>
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </InputGroup>
          )}
          
          <InputGroup>
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              minLength={6}
            />
          </InputGroup>
          
          <SubmitButton type="submit" disabled={isLoading}>
            {isLoading 
              ? 'Please wait...' 
              : activeTab === 'login' ? 'Sign In' : 'Create Account'
            }
          </SubmitButton>
        </Form>
      </AuthCard>
    </Container>
  );
};

export default AuthScreen;
