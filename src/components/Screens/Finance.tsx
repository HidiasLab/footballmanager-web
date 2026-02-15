import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { api } from '../../api/client';

const Container = styled.div`
  padding: 24px;
`;

const Header = styled.div`
  margin-bottom: 24px;
  
  h1 {
    font-size: 28px;
    font-weight: 700;
    color: white;
    margin-bottom: 8px;
  }
  
  p {
    color: var(--fm-text-secondary);
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
`;

const StatCard = styled.div<{ color?: string }>`
  background: ${props => {
    switch (props.color) {
      case 'green': return 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.2))';
      case 'red': return 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.2))';
      case 'blue': return 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(37, 99, 235, 0.2))';
      case 'amber': return 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(217, 119, 6, 0.2))';
      default: return 'rgba(30, 41, 59, 0.6)';
    }
  }};
  border: 1px solid ${props => {
    switch (props.color) {
      case 'green': return 'rgba(16, 185, 129, 0.3)';
      case 'red': return 'rgba(239, 68, 68, 0.3)';
      case 'blue': return 'rgba(59, 130, 246, 0.3)';
      case 'amber': return 'rgba(245, 158, 11, 0.3)';
      default: return 'var(--fm-border)';
    }
  }};
  border-radius: 12px;
  padding: 20px;
  
  .label {
    font-size: 12px;
    color: var(--fm-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  
  .value {
    font-size: 28px;
    font-weight: 700;
    color: ${props => {
      switch (props.color) {
        case 'green': return '#10b981';
        case 'red': return '#ef4444';
        case 'blue': return '#3b82f6';
        case 'amber': return '#f59e0b';
        default: return 'white';
      }
    }};
  }
  
  .sublabel {
    font-size: 13px;
    color: var(--fm-text-secondary);
    margin-top: 4px;
  }
`;

const Card = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
  margin-bottom: 24px;
`;

const CardTitle = styled.h2`
  font-size: 20px;
  font-weight: 700;
  color: white;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ProgressBar = styled.div`
  height: 8px;
  background: rgba(255,255,255,0.1);
  border-radius: 4px;
  overflow: hidden;
  margin-top: 8px;
  
  .fill {
    height: 100%;
    background: linear-gradient(90deg, #10b981, #059669);
    border-radius: 4px;
    transition: width 0.3s;
  }
`;

const SponsorCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid rgba(255,255,255,0.1);
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
  
  .logo {
    width: 60px;
    height: 60px;
    background: linear-gradient(135deg, #3b82f6, #8b5cf6);
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    font-weight: 700;
    color: white;
  }
  
  .info {
    flex: 1;
    
    .name {
      font-weight: 600;
      color: white;
      margin-bottom: 4px;
    }
    
    .details {
      font-size: 13px;
      color: var(--fm-text-secondary);
    }
  }
  
  .value {
    text-align: right;
    
    .amount {
      font-size: 20px;
      font-weight: 700;
      color: #10b981;
    }
    
    .period {
      font-size: 12px;
      color: var(--fm-text-muted);
    }
  }
`;

const ActionButton = styled.button<{ variant?: 'primary' | 'danger' }>`
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.variant === 'danger' 
    ? 'linear-gradient(135deg, #ef4444, #dc2626)' 
    : 'linear-gradient(135deg, #3b82f6, #2563eb)'};
  color: white;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }
`;

const TicketPriceInput = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  
  .label {
    flex: 1;
    color: white;
    font-weight: 500;
  }
  
  input {
    width: 100px;
    padding: 10px;
    border-radius: 8px;
    border: 1px solid var(--fm-border);
    background: rgba(15, 23, 42, 0.5);
    color: white;
    font-size: 16px;
    text-align: center;
  }
  
  .currency {
    color: var(--fm-text-muted);
  }
`;

const TransactionRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  
  &:last-child {
    border-bottom: none;
  }
  
  .date {
    width: 80px;
    font-size: 13px;
    color: var(--fm-text-muted);
  }
  
  .type {
    width: 120px;
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 12px;
    background: rgba(59, 130, 246, 0.2);
    color: #3b82f6;
    text-align: center;
  }
  
  .description {
    flex: 1;
    color: var(--fm-text-secondary);
    font-size: 14px;
  }
  
  .amount {
    font-weight: 600;
    color: ${props => props.children && (props.children as any).props?.negative ? '#ef4444' : '#10b981'};
  }
`;

const ConfidenceMeter = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    
    .title {
      font-weight: 600;
      color: white;
    }
    
    .value {
      font-size: 24px;
      font-weight: 700;
      color: ${props => (props as any).confidence > 80 ? '#10b981' : (props as any).confidence > 50 ? '#f59e0b' : '#ef4444'};
    }
  }
  
  .bar {
    height: 12px;
    background: rgba(255,255,255,0.1);
    border-radius: 6px;
    overflow: hidden;
    
    .fill {
      height: 100%;
      width: ${props => (props as any).confidence}%; 
      background: ${props => (props as any).confidence > 80 ? 'linear-gradient(90deg, #10b981, #059669)' : (props as any).confidence > 50 ? 'linear-gradient(90deg, #f59e0b, #d97706)' : 'linear-gradient(90deg, #ef4444, #dc2626)'};
      border-radius: 6px;
      transition: width 0.3s;
    }
  }
`;

const Finance: React.FC = () => {
  const { currentSaveId, currentClub } = useGameStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'sponsors' | 'tickets' | 'transactions'>('overview');
  const [financeData, setFinanceData] = useState<any>(null);
  const [sponsors, setSponsors] = useState<any[]>([]);
  const [availableSponsors, setAvailableSponsors] = useState<any[]>([]);
  const [ticketPrices, setTicketPrices] = useState({ league: 45, cup: 35, european: 75 });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [boardConfidence, setBoardConfidence] = useState<any>(null);
  
  useEffect(() => {
    if (currentSaveId) {
      loadFinanceData();
    }
  }, [currentSaveId]);
  
  const loadFinanceData = async () => {
    const response = await api.getFinancialOverview(currentSaveId!);
    if (response.data) {
      setFinanceData(response.data);
      setSponsors(response.data.sponsors || []);
      setTicketPrices(response.data.stadium?.ticketPrices || { league: 45, cup: 35, european: 75 });
    }
    
    const sponsorResponse = await api.getAvailableSponsors(currentSaveId!);
    if (sponsorResponse.data) {
      setAvailableSponsors(sponsorResponse.data.sponsors || []);
    }
    
    const boardResponse = await api.getBoardConfidence(currentSaveId!);
    if (boardResponse.data) {
      setBoardConfidence(boardResponse.data);
    }
    
    const transResponse = await api.getTransactions(currentSaveId!);
    if (transResponse.data) {
      setTransactions(transResponse.data.transactions || []);
    }
  };
  
  const handleSignSponsor = async (sponsor: any) => {
    const response = await api.signSponsor(currentSaveId!, { sponsorId: sponsor.id, sponsorData: sponsor });
    if (response.data) {
      alert(`Sponsor deal signed! Upfront payment: €${(response.data.upfrontPayment / 1000000).toFixed(1)}M`);
      loadFinanceData();
    }
  };
  
  const handleUpdateTicketPrices = async () => {
    await api.updateTicketPrices(currentSaveId!, ticketPrices);
    alert('Ticket prices updated!');
  };
  
  const formatMoney = (amount: number) => {
    if (amount >= 1000000) {
      return `€${(amount / 1000000).toFixed(1)}M`;
    }
    if (amount >= 1000) {
      return `€${(amount / 1000).toFixed(0)}K`;
    }
    return `€${amount}`;
  };
  
  return (
    <Container>
      <Header>
        <h1>💰 Finances</h1>
        <p>Manage your club's financial operations</p>
      </Header>
      
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {(['overview', 'sponsors', 'tickets', 'transactions'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 24px',
              borderRadius: 8,
              border: 'none',
              background: activeTab === tab ? '#3b82f6' : 'rgba(255,255,255,0.1)',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 600,
              textTransform: 'capitalize',
            }}
          >
            {tab}
          </button>
        ))}
      </div>
      
      {activeTab === 'overview' && financeData && (
        <>
          <StatsGrid>
            <StatCard color="green">
              <div className="label">Current Balance</div>
              <div className="value">{formatMoney(financeData.overview.balance)}</div>
            </StatCard>
            <StatCard color="blue">
              <div className="label">Transfer Budget</div>
              <div className="value">{formatMoney(financeData.overview.transferBudget)}</div>
            </StatCard>
            <StatCard color="amber">
              <div className="label">Wage Budget</div>
              <div className="value">{formatMoney(financeData.overview.wageBudget)}/week</div>
              <div className="sublabel">Using {financeData.overview.wageBudgetUsed.toFixed(0)}%</div>
              <ProgressBar>
                <div className="fill" style={{ width: `${Math.min(100, financeData.overview.wageBudgetUsed)}%` }} />
              </ProgressBar>
            </StatCard>
            <StatCard>
              <div className="label">Weekly Wages</div>
              <div className="value">{formatMoney(financeData.overview.weeklyWageBill)}</div>
            </StatCard>
          </StatsGrid>
          
          <Card>
            <CardTitle>📊 Revenue Breakdown (Annual)</CardTitle>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              <div>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 14, marginBottom: 4 }}>Matchday Revenue</div>
                <div style={{ color: '#10b981', fontSize: 24, fontWeight: 700 }}>{formatMoney(financeData.revenue.matchday)}</div>
              </div>
              <div>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 14, marginBottom: 4 }}>Sponsorship</div>
                <div style={{ color: '#3b82f6', fontSize: 24, fontWeight: 700 }}>{formatMoney(financeData.revenue.sponsorship)}</div>
              </div>
              <div>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 14, marginBottom: 4 }}>TV Rights</div>
                <div style={{ color: '#f59e0b', fontSize: 24, fontWeight: 700 }}>{formatMoney(financeData.revenue.tvRights)}</div>
              </div>
            </div>
          </Card>
          
          <Card>
            <CardTitle>🏟️ Stadium</CardTitle>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
              <div>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 13 }}>Name</div>
                <div style={{ color: 'white', fontWeight: 600 }}>{financeData.stadium.name}</div>
              </div>
              <div>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 13 }}>Capacity</div>
                <div style={{ color: 'white', fontWeight: 600 }}>{financeData.stadium.capacity.toLocaleString()}</div>
              </div>
              <div>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 13 }}>Avg Attendance</div>
                <div style={{ color: 'white', fontWeight: 600 }}>{financeData.stadium.avgAttendance.toLocaleString()}</div>
              </div>
              <div>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 13 }}>Attendance Rate</div>
                <div style={{ color: 'white', fontWeight: 600 }}>{financeData.stadium.attendanceRate}%</div>
              </div>
            </div>
          </Card>
          
          {boardConfidence && (
            <Card>
              <CardTitle>👔 Board Confidence</CardTitle>
              <ConfidenceMeter confidence={boardConfidence.confidence}>
                <div className="header">
                  <span className="title">Overall Confidence</span>
                  <span className="value">{boardConfidence.confidence}%</span>
                </div>
                <div className="bar">
                  <div className="fill" />
                </div>
              </ConfidenceMeter>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                {Object.entries(boardConfidence.factors).map(([key, value]) => (
                  <div key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                    <span style={{ color: 'var(--fm-text-secondary)', textTransform: 'capitalize' }}>
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    <span style={{ color: 'white', fontWeight: 600 }}>{value as number}%</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
      
      {activeTab === 'sponsors' && (
        <>
          <Card>
            <CardTitle>🤝 Current Sponsors</CardTitle>
            {sponsors.length === 0 ? (
              <p style={{ color: 'var(--fm-text-secondary)' }}>No active sponsors. Sign deals below to increase revenue.</p>
            ) : (
              sponsors.map((sponsor) => (
                <SponsorCard key={sponsor.id}>
                  <div className="logo">{sponsor.name[0]}</div>
                  <div className="info">
                    <div className="name">{sponsor.name}</div>
                    <div className="details">{sponsor.type} Sponsor • {sponsor.contractLength} years</div>
                  </div>
                  <div className="value">
                    <div className="amount">{formatMoney(sponsor.annualValue)}/yr</div>
                    <div className="period">€{((sponsor.annualValue / 52) / 1000).toFixed(0)}K/week</div>
                  </div>
                </SponsorCard>
              ))
            )}
          </Card>
          
          <Card>
            <CardTitle>🔍 Available Sponsors</CardTitle>
            {availableSponsors.map((sponsor) => (
              <SponsorCard key={sponsor.name}>
                <div className="logo">{sponsor.name[0]}</div>
                <div className="info">
                  <div className="name">{sponsor.name}</div>
                  <div className="details">{sponsor.type} • {sponsor.industry} • {sponsor.contractLength} years</div>
                </div>
                <div className="value">
                  <div className="amount">{formatMoney(sponsor.annualValue)}/yr</div>
                  <ActionButton onClick={() => handleSignSponsor(sponsor)} style={{ marginTop: 8 }}>
                    Sign Deal
                  </ActionButton>
                </div>
              </SponsorCard>
            ))}
          </Card>
        </>
      )}
      
      {activeTab === 'tickets' && (
        <Card>
          <CardTitle>🎫 Ticket Prices</CardTitle>
          <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
            Adjust ticket prices for different competitions. Higher prices may reduce attendance.
          </p>
          
          <TicketPriceInput>
            <span className="label">League Matches</span>
            <input
              type="number"
              value={ticketPrices.league}
              onChange={(e) => setTicketPrices({ ...ticketPrices, league: Number(e.target.value) })}
            />
            <span className="currency">€</span>
          </TicketPriceInput>
          
          <TicketPriceInput>
            <span className="label">Cup Matches</span>
            <input
              type="number"
              value={ticketPrices.cup}
              onChange={(e) => setTicketPrices({ ...ticketPrices, cup: Number(e.target.value) })}
            />
            <span className="currency">€</span>
          </TicketPriceInput>
          
          <TicketPriceInput>
            <span className="label">European Matches</span>
            <input
              type="number"
              value={ticketPrices.european}
              onChange={(e) => setTicketPrices({ ...ticketPrices, european: Number(e.target.value) })}
            />
            <span className="currency">€</span>
          </TicketPriceInput>
          
          <ActionButton onClick={handleUpdateTicketPrices} style={{ marginTop: 16 }}>
            Update Prices
          </ActionButton>
        </Card>
      )}
      
      {activeTab === 'transactions' && (
        <Card>
          <CardTitle>📜 Recent Transactions</CardTitle>
          {transactions.length === 0 ? (
            <p style={{ color: 'var(--fm-text-secondary)' }}>No transactions recorded yet.</p>
          ) : (
            transactions.slice(0, 20).map((t: any) => (
              <TransactionRow key={t.id}>
                <span className="date">{new Date(t.date).toLocaleDateString()}</span>
                <span className="type">{t.type.replace('_', ' ')}</span>
                <span className="description">{t.description}</span>
                <span className="amount" style={{ color: t.amount > 0 ? '#10b981' : '#ef4444' }}>
                  {t.amount > 0 ? '+' : ''}{formatMoney(t.amount)}
                </span>
              </TransactionRow>
            ))
          )}
        </Card>
      )}
    </Container>
  );
};

export default Finance;
