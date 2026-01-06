// Use relative URL so it works on any deployment (Railway, localhost, etc.)
// Since frontend is served from the same origin as the backend
const API_BASE_URL = "/api/v1";

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /* -----------------------------------------------------
     ACCOUNTS
     ----------------------------------------------------- */
  async getAccounts() {
    return this.request("/account/getAccounts");
  }

  async removeAccount(accountId) {
    return this.request(`/account/${accountId}`, {
      method: "DELETE",
    });
  }

  async refreshToken(clientId) {
    return this.request(`/account/refreshToken/${clientId}`, {
      method: "POST",
    });
  }

  /* -----------------------------------------------------
     AUTH
     ----------------------------------------------------- */
  async initiateOAuth() {
    return this.request("/auth/connect");
  }

  /* -----------------------------------------------------
     EMAILS / LOGS
     ----------------------------------------------------- */
  async getAllEmails(page = 1, limit = 20) {
    return this.request(`/email/getAllEmails?page=${page}&limit=${limit}`);
  }

  async getStats() {
    return this.request("/stats/getStats");
  }

  /* -----------------------------------------------------
     SMTP
     ----------------------------------------------------- */
  async getSMTPConfig() {
    return this.request("/smtp/getSMTPConfig");
  }

  async updateSMTPConfig(data) {
    return this.request("/smtp/updateSMTPConfig", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async testSMTP(data) {
    return this.request("/smtp/test", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async toggleForwarding(enabled) {
    return this.request("/smtp/toggle", {
      method: "POST",
      body: JSON.stringify({ enabled }),
    });
  }

  /* -----------------------------------------------------
     CONTACTS
     ----------------------------------------------------- */
  async getFolders(accountId) {
    return this.request(`/contacts/folders`, {
      method: "POST",
      body: JSON.stringify({ accountId }),
    });
  }

  async extractContacts(accountId, folderId = "all") {
    return this.request("/contacts/extract", {
      method: "POST",
      body: JSON.stringify({ accountId, folderId }),
    });
  }

  async cleanContacts(accountId, contacts) {
    return this.request("/contacts/clean", {
      method: "POST",
      body: JSON.stringify({ accountId, contacts }),
    });
  }

  /* -----------------------------------------------------
     VALIDATE + AUTO-SAVE CONTACTS
     ----------------------------------------------------- */
  async validateContacts(accountId, contacts, folderId, folderName) {
    return this.request("/contacts/validate", {
      method: "POST",
      body: JSON.stringify({
        accountId,
        contacts,
        folderId,
        folderName,
      }),
    });
  }

  /* -----------------------------------------------------
     SAVE MERGED CONTACTS TO DB
     ----------------------------------------------------- */
  async saveContactsToDB(accountId, contacts, folderId, folderName) {
    return this.request(`/contacts/save`, {
      method: "POST",
      body: JSON.stringify({ accountId, contacts, folderId, folderName }),
    });
  }

  async getStoredContacts(accountId) {
    return this.request(`/contacts/stored/${accountId}`);
  }

  /* -----------------------------------------------------
     FILTERS
     ----------------------------------------------------- */
  async getFilters(accountId) {
    return this.request(`/filters/${accountId}`);
  }

  async addFilter(accountId, data) {
    return this.request(`/filters/${accountId}`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateFilter(id, data) {
    return this.request(`/filters/item/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteFilter(id) {
    return this.request(`/filters/item/${id}`, {
      method: "DELETE",
    });
  }

  async updateFilterSettings(accountId, data) {
    return this.request(`/filters/settings/${accountId}`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  /* -----------------------------------------------------
     ⭐ SENDER (Final Clean Version)
     ----------------------------------------------------- */

  // load templates list
  async getSenderTemplates() {
    return this.request(`/sender/templates`);
  }

  // get stored sender contacts
  async getSenderContacts(accountId) {
    return this.request(`/sender/contacts/${accountId}`);
  }

  // send test email
  async sendTestEmail(data) {
    return this.request(`/sender/test`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // bulk send
  async sendBulk(data) {
    return this.request(`/sender/send`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
}

/* -----------------------------------------------------
   EXPORT SINGLETON SERVICE
   ----------------------------------------------------- */
export const apiService = new ApiService();
export default apiService;

