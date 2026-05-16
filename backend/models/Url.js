// In-memory storage for URLs
const urls = new Map();

class Url {
  constructor(data) {
    this.alias = data.alias;
    this.originalUrl = data.originalUrl;
    this.createdAt = data.createdAt || new Date();
  }

  async save() {
    urls.set(this.alias, this);
    return this;
  }

  static async findOne(query) {
    if (query.alias) {
      return urls.get(query.alias) || null;
    }
    return null;
  }

  static async find() {
    return Array.from(urls.values());
  }

  static async deleteMany() {
    urls.clear();
  }
}

module.exports = Url;
