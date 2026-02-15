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

const TabButtons = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  flex-wrap: wrap;
`;

const TabButton = styled.button<{ active: boolean }>`
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.active ? '#3b82f6' : 'rgba(255,255,255,0.1)'};
  color: white;
  
  &:hover {
    background: ${props => props.active ? '#2563eb' : 'rgba(255,255,255,0.2)'};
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

const MediaRelationsBar = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  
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
      color: ${props => (props as any).relations > 70 ? '#10b981' : (props as any).relations > 40 ? '#f59e0b' : '#ef4444'};
    }
  }
  
  .bar {
    height: 12px;
    background: rgba(255,255,255,0.1);
    border-radius: 6px;
    overflow: hidden;
    
    .fill {
      height: 100%;
      width: ${props => (props as any).relations}%;
      background: ${props => (props as any).relations > 70 ? 'linear-gradient(90deg, #10b981, #059669)' : (props as any).relations > 40 ? 'linear-gradient(90deg, #f59e0b, #d97706)' : 'linear-gradient(90deg, #ef4444, #dc2626)'};
      border-radius: 6px;
      transition: width 0.3s;
    }
  }
  
  .label {
    margin-top: 8px;
    font-size: 13px;
    color: var(--fm-text-muted);
    text-align: center;
  }
`;

const NewsCard = styled.div<{ unread?: boolean }>`
  background: ${props => props.unread ? 'rgba(59, 130, 246, 0.1)' : 'rgba(15, 23, 42, 0.5)'};
  border-left: 3px solid ${props => props.unread ? '#3b82f6' : 'transparent'};
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: rgba(59, 130, 246, 0.15);
  }
  
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    
    .title {
      font-weight: 600;
      color: white;
      font-size: 15px;
    }
    
    .date {
      font-size: 12px;
      color: var(--fm-text-muted);
    }
  }
  
  .content {
    color: var(--fm-text-secondary);
    font-size: 14px;
    line-height: 1.5;
  }
  
  .unread-badge {
    background: #3b82f6;
    color: white;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 600;
  }
`;

const QuestionCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  border: 1px solid rgba(255,255,255,0.1);
  
  .question {
    font-size: 16px;
    font-weight: 600;
    color: white;
    margin-bottom: 16px;
  }
  
  .source {
    font-size: 12px;
    color: var(--fm-text-muted);
    margin-bottom: 12px;
  }
`;

const ResponseOption = styled.button<{ selected?: boolean }>`
  width: 100%;
  padding: 12px 16px;
  margin-bottom: 8px;
  border-radius: 8px;
  border: 2px solid ${props => props.selected ? '#3b82f6' : 'rgba(255,255,255,0.1)'};
  background: ${props => props.selected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.05)'};
  color: white;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #3b82f6;
    background: rgba(59, 130, 246, 0.1);
  }
  
  .effects {
    display: flex;
    gap: 12px;
    margin-top: 8px;
    font-size: 12px;
    
    .effect {
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba(255,255,255,0.1);
    }
  }
`;

const RumorCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  border: 1px solid rgba(255,255,255,0.1);
  
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    
    .player {
      font-weight: 600;
      color: white;
    }
    
    .type {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      background: ${props => (props as any).type === 'incoming' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'};
      color: ${props => (props as any).type === 'incoming' ? '#10b981' : '#ef4444'};
    }
  }
  
  .details {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-bottom: 12px;
    
    .detail {
      .label {
        font-size: 11px;
        color: var(--fm-text-muted);
        text-transform: uppercase;
      }
      .value {
        font-size: 14px;
        color: white;
        font-weight: 500;
      }
    }
  }
  
  .reliability {
    display: flex;
    gap: 4px;
    align-items: center;
    
    .star {
      color: #f59e0b;
    }
  }
  
  .source {
    font-size: 12px;
    color: var(--fm-text-muted);
    margin-top: 8px;
  }
`;

const ReactionCard = styled.div<{ sentiment: string }>`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  border-left: 3px solid ${props => {
    switch ((props as any).sentiment) {
      case 'positive': return '#10b981';
      case 'negative': return '#ef4444';
      default: return '#f59e0b';
    }
  }};
  
  .headline {
    font-weight: 600;
    color: white;
    margin-bottom: 8px;
  }
  
  .summary {
    color: var(--fm-text-secondary);
    font-size: 14px;
    margin-bottom: 8px;
  }
  
  .source {
    font-size: 12px;
    color: var(--fm-text-muted);
  }
`;

const ActionButton = styled.button`
  padding: 14px 28px;
  border-radius: 10px;
  border: none;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: white;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Media: React.FC = () => {
  const { currentSaveId, currentClub } = useGameStore();
  const [activeTab, setActiveTab] = useState<'news' | 'press' | 'rumors' | 'reactions'>('news');
  const [mediaRelations, setMediaRelations] = useState(50);
  const [recentNews, setRecentNews] = useState<any[]>([]);
  const [rumors, setRumors] = useState<any[]>([]);
  const [reactions, setReactions] = useState<any[]>([]);
  const [pressConference, setPressConference] = useState<any>(null);
  const [selectedResponses, setSelectedResponses] = useState<Record<number, string>>({});
  const [conferenceSubmitted, setConferenceSubmitted] = useState(false);
  const [conferenceResults, setConferenceResults] = useState<any>(null);
  
  useEffect(() => {
    if (currentSaveId) {
      loadMediaData();
    }
  }, [currentSaveId]);
  
  const loadMediaData = async () => {
    // Load dashboard data
    const dashboardResponse = await api.getMediaDashboard(currentSaveId!);
    if (dashboardResponse.data) {
      setMediaRelations(dashboardResponse.data.mediaRelations);
      setRecentNews(dashboardResponse.data.recentNews || []);
    }
    
    // Load rumors
    const rumorsResponse = await api.getTransferRumors(currentSaveId!);
    if (rumorsResponse.data) {
      setRumors(rumorsResponse.data.rumors);
    }
    
    // Load reactions
    const reactionsResponse = await api.getMediaReactions(currentSaveId!, 7);
    if (reactionsResponse.data) {
      setReactions(reactionsResponse.data.reactions);
      setMediaRelations(reactionsResponse.data.mediaRelations);
    }
  };
  
  const startPressConference = async (type: string) => {
    const response = await api.getPressConferenceSetup(currentSaveId!, type);
    if (response.data) {
      setPressConference(response.data);
      setSelectedResponses({});
      setConferenceSubmitted(false);
      setConferenceResults(null);
      setActiveTab('press');
    }
  };
  
  const submitPressConference = async () => {
    if (!pressConference) return;
    
    const responses = Object.entries(selectedResponses).map(([index, responseKey]) => ({
      question: pressConference.questions[Number(index)].text,
      responseKey,
    }));
    
    const response = await api.submitPressConference(currentSaveId!, {
      responses,
      conferenceType: pressConference.conferenceType,
    });
    
    if (response.data) {
      setConferenceSubmitted(true);
      setConferenceResults(response.data);
      setMediaRelations(response.data.effects.newMediaRelations);
    }
  };
  
  const markAsRead = async (newsId: string) => {
    await api.markNewsAsRead(currentSaveId!, newsId);
    setRecentNews(prev => prev.map(n => n.id === newsId ? { ...n, isRead: true } : n));
  };
  
  return (
    <Container>
      <Header>
        <h1>📰 Media Center</h1>
        <p>Manage press relations and stay informed</p>
      </Header>
      
      <MediaRelationsBar relations={mediaRelations}>
        <div className="header">
          <span className="title">Media Relations</span>
          <span className="value">{mediaRelations}%</span>
        </div>
        <div className="bar">
          <div className="fill" />
        </div>
        <div className="label">
          {mediaRelations > 70 ? 'Excellent - Media are supportive' : 
           mediaRelations > 40 ? 'Fair - Room for improvement' : 
           'Poor - Media are hostile'}
        </div>
      </MediaRelationsBar>
      
      <TabButtons>
        <TabButton active={activeTab === 'news'} onClick={() => setActiveTab('news')}>
          📰 News ({recentNews.filter(n => !n.isRead).length})
        </TabButton>
        <TabButton active={activeTab === 'press'} onClick={() => setActiveTab('press')}>
          🎤 Press Conference
        </TabButton>
        <TabButton active={activeTab === 'rumors'} onClick={() => setActiveTab('rumors')}>
          💬 Rumors ({rumors.length})
        </TabButton>
        <TabButton active={activeTab === 'reactions'} onClick={() => setActiveTab('reactions')}>
          📊 Reactions
        </TabButton>
      </TabButtons>
      
      {activeTab === 'news' && (
        <Card>
          <CardTitle>Latest News</CardTitle>
          {recentNews.length === 0 ? (
            <p style={{ color: 'var(--fm-text-secondary)' }}>No recent news.</p>
          ) : (
            recentNews.map((news) => (
              <NewsCard 
                key={news.id} 
                unread={!news.isRead}
                onClick={() => !news.isRead && markAsRead(news.id)}
              >
                <div className="header">
                  <span className="title">{news.title}</span>
                  <span className="date">{new Date(news.date).toLocaleDateString()}</span>
                </div>
                <p className="content">{news.content}</p>
                {!news.isRead && <span className="unread-badge">NEW</span>}
              </NewsCard>
            ))
          )}
        </Card>
      )}
      
      {activeTab === 'press' && !pressConference && (
        <Card>
          <CardTitle>🎤 Press Conference Options</CardTitle>
          <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
            Hold a press conference to address the media and influence player morale and media relations.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <ActionButton onClick={() => startPressConference('pre_match')}>
              Pre-Match Conference
            </ActionButton>
            <ActionButton onClick={() => startPressConference('post_match')}>
              Post-Match Conference
            </ActionButton>
            <ActionButton onClick={() => startPressConference('general')}>
              General Press Conference
            </ActionButton>
            <ActionButton onClick={() => startPressConference('crisis')}>
              Crisis Meeting
            </ActionButton>
          </div>
        </Card>
      )}
      
      {activeTab === 'press' && pressConference && !conferenceSubmitted && (
        <>
          <Card>
            <CardTitle>{pressConference.title}</CardTitle>
            <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
              Answer the media's questions carefully. Your responses will affect player morale and media relations.
            </p>
            
            {pressConference.questions.map((q: any, index: number) => (
              <QuestionCard key={index}>
                <div className="source">{pressConference.attendingMedia[index % pressConference.attendingMedia.length]?.name} asks:</div>
                <div className="question">{q.text}</div>
                
                {pressConference.responseOptions.map((option: any) => (
                  <ResponseOption
                    key={option.key}
                    selected={selectedResponses[index] === option.key}
                    onClick={() => setSelectedResponses({ ...selectedResponses, [index]: option.key })}
                  >
                    {option.text}
                    <div className="effects">
                      <span className="effect" style={{ color: option.moraleEffect > 0 ? '#10b981' : option.moraleEffect < 0 ? '#ef4444' : 'white' }}>
                        Morale: {option.moraleEffect > 0 ? '+' : ''}{option.moraleEffect}
                      </span>
                      <span className="effect" style={{ color: option.mediaEffect > 0 ? '#10b981' : option.mediaEffect < 0 ? '#ef4444' : 'white' }}>
                        Media: {option.mediaEffect > 0 ? '+' : ''}{option.mediaEffect}
                      </span>
                    </div>
                  </ResponseOption>
                ))}
              </QuestionCard>
            ))}
            
            <ActionButton 
              onClick={submitPressConference}
              disabled={Object.keys(selectedResponses).length !== pressConference.questions.length}
              style={{ marginTop: 16 }}
            >
              Submit Responses
            </ActionButton>
          </Card>
        </>
      )}
      
      {activeTab === 'press' && conferenceSubmitted && conferenceResults && (
        <Card>
          <CardTitle>✅ Press Conference Complete</CardTitle>
          
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ color: 'white', marginBottom: 12 }}>Effects:</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              <div style={{ textAlign: 'center', padding: 16, background: 'rgba(255,255,255,0.05)', borderRadius: 8 }}>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 12 }}>Player Morale</div>
                <div style={{ color: conferenceResults.effects.moraleChange >= 0 ? '#10b981' : '#ef4444', fontSize: 24, fontWeight: 700 }}>
                  {conferenceResults.effects.moraleChange > 0 ? '+' : ''}{conferenceResults.effects.moraleChange}
                </div>
              </div>
              <div style={{ textAlign: 'center', padding: 16, background: 'rgba(255,255,255,0.05)', borderRadius: 8 }}>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 12 }}>Media Relations</div>
                <div style={{ color: conferenceResults.effects.mediaRelationsChange >= 0 ? '#10b981' : '#ef4444', fontSize: 24, fontWeight: 700 }}>
                  {conferenceResults.effects.mediaRelationsChange > 0 ? '+' : ''}{conferenceResults.effects.mediaRelationsChange}
                </div>
              </div>
              <div style={{ textAlign: 'center', padding: 16, background: 'rgba(255,255,255,0.05)', borderRadius: 8 }}>
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 12 }}>Pressure</div>
                <div style={{ color: conferenceResults.effects.pressureChange <= 0 ? '#10b981' : '#ef4444', fontSize: 24, fontWeight: 700 }}>
                  {conferenceResults.effects.pressureChange > 0 ? '+' : ''}{conferenceResults.effects.pressureChange}
                </div>
              </div>
            </div>
          </div>
          
          <div>
            <h3 style={{ color: 'white', marginBottom: 12 }}>Media Headlines:</h3>
            {conferenceResults.headlines.map((headline: any, index: number) => (
              <NewsCard key={index}>
                <div className="header">
                  <span className="title">{headline.title}</span>
                </div>
                <p className="content">{headline.content}</p>
              </NewsCard>
            ))}
          </div>
          
          <ActionButton onClick={() => { setPressConference(null); setConferenceSubmitted(false); }} style={{ marginTop: 16 }}>
            Back to Options
          </ActionButton>
        </Card>
      )}
      
      {activeTab === 'rumors' && (
        <Card>
          <CardTitle>💬 Transfer Rumors</CardTitle>
          <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
            Latest transfer speculation from the media. Higher reliability means more trustworthy sources.
          </p>
          {rumors.map((rumor) => (
            <RumorCard key={rumor.id} type={rumor.type}>
              <div className="header">
                <span className="player">{rumor.playerName} ({rumor.position})</span>
                <span className="type">{rumor.type === 'incoming' ? 'Incoming' : 'Outgoing'}</span>
              </div>
              <div className="details">
                <div className="detail">
                  <div className="label">{rumor.type === 'incoming' ? 'From' : 'To'}</div>
                  <div className="value">{rumor.type === 'incoming' ? rumor.fromClub : rumor.toClub}</div>
                </div>
                <div className="detail">
                  <div className="label">Rumored Fee</div>
                  <div className="value">€{(rumor.rumoredFee / 1000000).toFixed(1)}M</div>
                </div>
                <div className="detail">
                  <div className="label">Posted</div>
                  <div className="value">{rumor.daysAgo} days ago</div>
                </div>
              </div>
              <div className="reliability">
                <span style={{ color: 'var(--fm-text-muted)', fontSize: 12, marginRight: 8 }}>Reliability:</span>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className="star">{i < rumor.reliability ? '★' : '☆'}</span>
                ))}
              </div>
              <div className="source">Source: {rumor.source}</div>
            </RumorCard>
          ))}
        </Card>
      )}
      
      {activeTab === 'reactions' && (
        <Card>
          <CardTitle>📊 Media Reactions</CardTitle>
          <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
            How the media has responded to your recent results and performances.
          </p>
          {reactions.length === 0 ? (
            <p style={{ color: 'var(--fm-text-secondary)' }}>No recent media reactions.</p>
          ) : (
            reactions.map((reaction, index) => (
              <ReactionCard key={index} sentiment={reaction.sentiment}>
                <div className="headline">{reaction.headline}</div>
                <p className="summary">{reaction.summary}</p>
                <div className="source">— {reaction.source}</div>
              </ReactionCard>
            ))
          )}
        </Card>
      )}
    </Container>
  );
};

export default Media;
