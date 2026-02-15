import React, { useState } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { mockClubs } from '../../data/mockData';
import { Transfer, Player } from '../../types';

const Container = styled.div`
  padding: 24px;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 16px;
  
  h1 {
    font-size: 28px;
    font-weight: 700;
    color: white;
  }
`;

const BudgetCard = styled.div`
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.2));
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 12px;
  padding: 16px 24px;
  
  .label {
    font-size: 12px;
    color: var(--fm-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  
  .value {
    font-size: 24px;
    font-weight: 700;
    color: #10b981;
  }
`;

const TransferTabs = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
`;

const Tab = styled.button<{ active: boolean }>`
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
  background: ${props => props.active ? '#3b82f6' : 'rgba(255,255,255,0.1)'};
  color: white;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
  
  &:hover {
    background: ${props => props.active ? '#2563eb' : 'rgba(255,255,255,0.2)'};
  }
  
  .badge {
    background: ${props => props.active ? 'rgba(255,255,255,0.2)' : '#ef4444'};
    color: white;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 12px;
  }
`;

const TransferGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 16px;
`;

const TransferCard = styled.div<{ status: string }>`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 20px;
  border: 1px solid ${props => {
    switch (props.status) {
      case 'completed': return 'rgba(16, 185, 129, 0.5)';
      case 'rejected': return 'rgba(239, 68, 68, 0.5)';
      default: return 'var(--fm-border)';
    }
  }};
  transition: all 0.2s;
  
  &:hover {
    border-color: #3b82f6;
    transform: translateY(-2px);
  }
`;

const TransferHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
`;

const PlayerInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  
  .avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: linear-gradient(135deg, #3b82f6, #8b5cf6);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 700;
    color: white;
  }
  
  .details {
    h3 {
      font-size: 16px;
      font-weight: 600;
      color: white;
      margin-bottom: 4px;
    }
    
    .meta {
      font-size: 13px;
      color: var(--fm-text-muted);
    }
  }
`;

const FeeBadge = styled.div`
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: white;
  padding: 8px 16px;
  border-radius: 20px;
  font-weight: 700;
  font-size: 14px;
`;

const TransferDetails = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 16px;
  padding: 12px;
  background: rgba(15, 23, 42, 0.5);
  border-radius: 8px;
`;

const DetailItem = styled.div`
  .label {
    font-size: 11px;
    color: var(--fm-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  
  .value {
    font-size: 14px;
    font-weight: 600;
    color: white;
  }
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 8px;
`;

const ActionButton = styled.button<{ variant: 'accept' | 'reject' | 'primary' | 'secondary' }>`
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  
  background: ${props => {
    switch (props.variant) {
      case 'accept': return 'linear-gradient(135deg, #10b981, #059669)';
      case 'reject': return 'rgba(239, 68, 68, 0.2)';
      case 'primary': return 'linear-gradient(135deg, #3b82f6, #2563eb)';
      case 'secondary': return 'rgba(255,255,255,0.1)';
    }
  }};
  
  color: ${props => props.variant === 'reject' ? '#ef4444' : 'white'};
  border: ${props => props.variant === 'reject' ? '1px solid rgba(239, 68, 68, 0.5)' : 'none'};
  
  &:hover {
    transform: translateY(-1px);
    opacity: 0.9;
  }
`;

const StatusBadge = styled.span<{ status: string }>`
  display: inline-block;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  background: ${props => {
    switch (props.status) {
      case 'completed': return 'rgba(16, 185, 129, 0.2)';
      case 'rejected': return 'rgba(239, 68, 68, 0.2)';
      case 'offer': return 'rgba(59, 130, 246, 0.2)';
      default: return 'rgba(255,255,255,0.1)';
    }
  }};
  color: ${props => {
    switch (props.status) {
      case 'completed': return '#10b981';
      case 'rejected': return '#ef4444';
      case 'offer': return '#3b82f6';
      default: return 'white';
    }
  }};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 48px;
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  border: 1px solid var(--fm-border);
  
  .icon {
    font-size: 48px;
    margin-bottom: 16px;
  }
  
  h3 {
    font-size: 20px;
    font-weight: 600;
    color: white;
    margin-bottom: 8px;
  }
  
  p {
    color: var(--fm-text-secondary);
  }
`;

const PlayerSearch = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
`;

const SearchInput = styled.input`
  flex: 1;
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid var(--fm-border);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
  }
  
  &::placeholder {
    color: var(--fm-text-muted);
  }
`;

const ClubSelect = styled.select`
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid var(--fm-border);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  min-width: 200px;
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
  }
`;

const PlayerList = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
`;

const PlayerCard = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid var(--fm-border);
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #3b82f6;
  }
  
  .avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: linear-gradient(135deg, #3b82f6, #8b5cf6);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 700;
    color: white;
    flex-shrink: 0;
  }
  
  .info {
    flex: 1;
    
    .name {
      font-weight: 600;
      color: white;
      margin-bottom: 4px;
    }
    
    .meta {
      font-size: 13px;
      color: var(--fm-text-muted);
    }
  }
  
  .value {
    text-align: right;
    
    .price {
      font-weight: 700;
      color: #10b981;
      font-size: 16px;
    }
    
    .wage {
      font-size: 12px;
      color: var(--fm-text-muted);
    }
  }
`;

const Transfers: React.FC = () => {
  const { 
    currentClub, 
    transfers, 
    acceptTransfer, 
    rejectTransfer, 
    generateTransferOffers 
  } = useGameStore();
  
  const [activeTab, setActiveTab] = useState<'inbox' | 'outbox' | 'search'>('inbox');
  const [selectedClub, setSelectedClub] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOfferModal, setShowOfferModal] = useState<Player | null>(null);
  const [offerAmount, setOfferAmount] = useState<number>(0);
  
  if (!currentClub) {
    return (
      <Container>
        <Header>
          <h1>Transfer Market</h1>
        </Header>
        <EmptyState>
          <div className="icon">💰</div>
          <h3>No Club Selected</h3>
          <p>Please select a club to access the transfer market.</p>
        </EmptyState>
      </Container>
    );
  }
  
  const incomingOffers = transfers.filter(t => 
    t.toClub === currentClub.name && t.status === 'offer'
  );
  
  const outgoingOffers = transfers.filter(t => 
    t.fromClub === currentClub.name
  );
  
  const transferHistory = transfers.filter(t => 
    (t.toClub === currentClub.name || t.fromClub === currentClub.name) && 
    t.status !== 'offer'
  );
  
  const handleAccept = (transferId: string) => {
    if (window.confirm('Are you sure you want to accept this offer?')) {
      acceptTransfer(transferId);
    }
  };
  
  const handleReject = (transferId: string) => {
    if (window.confirm('Are you sure you want to reject this offer?')) {
      rejectTransfer(transferId);
    }
  };
  
  const handleGenerateOffers = () => {
    const newOffers = generateTransferOffers();
    if (newOffers.length === 0) {
      alert('No new offers at this time. Try advancing the date.');
    }
  };
  
  // Get available players from other clubs
  const getAvailablePlayers = (): { player: Player; club: typeof mockClubs[0] }[] => {
    let players: { player: Player; club: typeof mockClubs[0] }[] = [];
    
    mockClubs.forEach(club => {
      if (club.id === currentClub.id) return;
      if (selectedClub && club.id !== selectedClub) return;
      
      club.squad.forEach(player => {
        if (searchQuery && !player.firstName.toLowerCase().includes(searchQuery.toLowerCase()) && 
            !player.lastName.toLowerCase().includes(searchQuery.toLowerCase())) return;
        players.push({ player, club });
      });
    });
    
    return players;
  };
  
  const calculatePlayerValue = (player: Player): number => {
    const tech = Object.values(player.attributes.technical);
    const ment = Object.values(player.attributes.mental);
    const phys = Object.values(player.attributes.physical);
    const allAttrs = [...tech, ...ment, ...phys];
    const avgAttr = allAttrs.reduce((a, b) => a + b, 0) / allAttrs.length;
    
    const baseValue = avgAttr * 1000000;
    const ageModifier = player.age < 25 ? 1.5 : player.age < 30 ? 1.2 : 0.8;
    const reputationModifier = 1 + (player.reputation / 100);
    
    return Math.floor(baseValue * ageModifier * reputationModifier);
  };
  
  const formatMoney = (amount: number): string => {
    if (amount >= 1000000) {
      return `£${(amount / 1000000).toFixed(1)}M`;
    }
    return `£${(amount / 1000).toFixed(0)}K`;
  };
  
  return (
    <Container>
      <Header>
        <h1>Transfer Market</h1>
        <BudgetCard>
          <div className="label">Transfer Budget</div>
          <div className="value">{formatMoney(currentClub.finances.transferBudget)}</div>
        </BudgetCard>
      </Header>
      
      <TransferTabs>
        <Tab 
          active={activeTab === 'inbox'} 
          onClick={() => setActiveTab('inbox')}
        >
          📥 Inbox
          {incomingOffers.length > 0 && <span className="badge">{incomingOffers.length}</span>}
        </Tab>
        <Tab 
          active={activeTab === 'outbox'} 
          onClick={() => setActiveTab('outbox')}
        >
          📤 Outbox
        </Tab>
        <Tab 
          active={activeTab === 'search'} 
          onClick={() => setActiveTab('search')}
        >
          🔍 Search Players
        </Tab>
      </TransferTabs>
      
      {activeTab === 'inbox' && (
        <>
          <div style={{ marginBottom: 16 }}>
            <ActionButton variant="primary" onClick={handleGenerateOffers}>
              🔄 Check for New Offers
            </ActionButton>
          </div>
          
          {incomingOffers.length === 0 ? (
            <EmptyState>
              <div className="icon">📭</div>
              <h3>No Incoming Offers</h3>
              <p>Check back later or click "Check for New Offers" to see if any clubs are interested in your players.</p>
            </EmptyState>
          ) : (
            <TransferGrid>
              {incomingOffers.map(transfer => (
                <TransferCard key={transfer.id} status={transfer.status}>
                  <TransferHeader>
                    <PlayerInfo>
                      <div className="avatar">
                        {transfer.playerName.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="details">
                        <h3>{transfer.playerName}</h3>
                        <div className="meta">From: {transfer.fromClub}</div>
                      </div>
                    </PlayerInfo>
                    <FeeBadge>{formatMoney(transfer.fee)}</FeeBadge>
                  </TransferHeader>
                  
                  <TransferDetails>
                    <DetailItem>
                      <div className="label">Offer From</div>
                      <div className="value">{transfer.fromClub}</div>
                    </DetailItem>
                    <DetailItem>
                      <div className="label">Date</div>
                      <div className="value">
                        {new Date(transfer.date).toLocaleDateString()}
                      </div>
                    </DetailItem>
                  </TransferDetails>
                  
                  <ActionButtons>
                    <ActionButton 
                      variant="accept" 
                      onClick={() => handleAccept(transfer.id)}
                    >
                      ✅ Accept
                    </ActionButton>
                    <ActionButton 
                      variant="reject" 
                      onClick={() => handleReject(transfer.id)}
                    >
                      ❌ Reject
                    </ActionButton>
                  </ActionButtons>
                </TransferCard>
              ))}
            </TransferGrid>
          )}
        </>
      )}
      
      {activeTab === 'outbox' && (
        <>
          {outgoingOffers.length === 0 && transferHistory.length === 0 ? (
            <EmptyState>
              <div className="icon">📤</div>
              <h3>No Transfer Activity</h3>
              <p>You haven't made any offers yet. Go to "Search Players" to find targets.</p>
            </EmptyState>
          ) : (
            <TransferGrid>
              {outgoingOffers.map(transfer => (
                <TransferCard key={transfer.id} status={transfer.status}>
                  <TransferHeader>
                    <PlayerInfo>
                      <div className="avatar">
                        {transfer.playerName.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="details">
                        <h3>{transfer.playerName}</h3>
                        <div className="meta">To: {transfer.toClub}</div>
                      </div>
                    </PlayerInfo>
                    <StatusBadge status={transfer.status}>
                      {transfer.status === 'offer' ? 'Pending' : transfer.status}
                    </StatusBadge>
                  </TransferHeader>
                  
                  <TransferDetails>
                    <DetailItem>
                      <div className="label">Your Offer</div>
                      <div className="value">{formatMoney(transfer.fee)}</div>
                    </DetailItem>
                    <DetailItem>
                      <div className="label">Date</div>
                      <div className="value">
                        {new Date(transfer.date).toLocaleDateString()}
                      </div>
                    </DetailItem>
                  </TransferDetails>
                </TransferCard>
              ))}
              
              {transferHistory.map(transfer => (
                <TransferCard key={transfer.id} status={transfer.status}>
                  <TransferHeader>
                    <PlayerInfo>
                      <div className="avatar">
                        {transfer.playerName.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="details">
                        <h3>{transfer.playerName}</h3>
                        <div className="meta">
                          {transfer.fromClub === currentClub.name ? 'Sold to' : 'Bought from'}: {' '}
                          {transfer.fromClub === currentClub.name ? transfer.toClub : transfer.fromClub}
                        </div>
                      </div>
                    </PlayerInfo>
                    <StatusBadge status={transfer.status}>
                      {transfer.status}
                    </StatusBadge>
                  </TransferHeader>
                  
                  <TransferDetails>
                    <DetailItem>
                      <div className="label">Fee</div>
                      <div className="value">{formatMoney(transfer.fee)}</div>
                    </DetailItem>
                    <DetailItem>
                      <div className="label">Date</div>
                      <div className="value">
                        {new Date(transfer.date).toLocaleDateString()}
                      </div>
                    </DetailItem>
                  </TransferDetails>
                </TransferCard>
              ))}
            </TransferGrid>
          )}
        </>
      )}
      
      {activeTab === 'search' && (
        <>
          <PlayerSearch>
            <SearchInput 
              placeholder="Search players by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <ClubSelect 
              value={selectedClub}
              onChange={(e) => setSelectedClub(e.target.value)}
            >
              <option value="">All Clubs</option>
              {mockClubs.filter(c => c.id !== currentClub.id).map(club => (
                <option key={club.id} value={club.id}>{club.name}</option>
              ))}
            </ClubSelect>
          </PlayerSearch>
          
          <PlayerList>
            {getAvailablePlayers().map(({ player, club }) => {
              const value = calculatePlayerValue(player);
              return (
                <PlayerCard 
                  key={player.id}
                  onClick={() => {
                    setShowOfferModal(player);
                    setOfferAmount(Math.floor(value * 0.9));
                  }}
                >
                  <div className="avatar">
                    {player.firstName.charAt(0)}{player.lastName.charAt(0)}
                  </div>
                  <div className="info">
                    <div className="name">{player.firstName} {player.lastName}</div>
                    <div className="meta">
                      {player.position} • {player.age} years • {club.shortName}
                    </div>
                  </div>
                  <div className="value">
                    <div className="price">{formatMoney(value)}</div>
                    <div className="wage">£{(player.contract.wage / 1000).toFixed(0)}K/wk</div>
                  </div>
                </PlayerCard>
              );
            })}
          </PlayerList>
          
          {getAvailablePlayers().length === 0 && (
            <EmptyState>
              <div className="icon">🔍</div>
              <h3>No Players Found</h3>
              <p>Try adjusting your search criteria or club filter.</p>
            </EmptyState>
          )}
        </>
      )}
      
      {showOfferModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: '#1e293b',
            borderRadius: 16,
            padding: 32,
            maxWidth: 400,
            width: '90%',
            border: '1px solid var(--fm-border)'
          }}>
            <h3 style={{ color: 'white', marginBottom: 16 }}>
              Make Offer for {showOfferModal.firstName} {showOfferModal.lastName}
            </h3>
            
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', color: 'var(--fm-text-muted)', marginBottom: 8 }}>
                Offer Amount
              </label>
              <input
                type="number"
                value={offerAmount}
                onChange={(e) => setOfferAmount(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: 12,
                  background: 'rgba(15,23,42,0.8)',
                  border: '1px solid var(--fm-border)',
                  borderRadius: 8,
                  color: 'white',
                  fontSize: 16
                }}
              />
              <div style={{ color: 'var(--fm-text-muted)', fontSize: 12, marginTop: 8 }}>
                Estimated value: {formatMoney(calculatePlayerValue(showOfferModal))}
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: 12 }}>
              <ActionButton 
                variant="primary" 
                onClick={() => {
                  const targetClub = mockClubs.find(c => 
                    c.squad.some(p => p.id === showOfferModal.id)
                  );
                  if (targetClub) {
                    useGameStore.getState().makeTransferOffer(showOfferModal.id, targetClub.id, offerAmount);
                  }
                  setShowOfferModal(null);
                }}
              >
                Submit Offer
              </ActionButton>
              <ActionButton 
                variant="secondary" 
                onClick={() => setShowOfferModal(null)}
              >
                Cancel
              </ActionButton>
            </div>
          </div>
        </div>
      )}
    </Container>
  );
};

export default Transfers;
