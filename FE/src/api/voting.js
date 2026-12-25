import { request } from './auth';

export const votingApi = {
  getActiveCampaign: () => request('/api/v1/voting/campaigns/active'),
  vote: (nomineeId) =>
    request(`/api/v1/voting/nominees/${nomineeId}/vote`, {
      method: 'POST',
    }),
};