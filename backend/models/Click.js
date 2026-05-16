// In-memory storage for Clicks
const clicks = [];

class Click {
  constructor(data) {
    this.alias = data.alias;
    this.clickedAt = data.clickedAt || new Date();
  }

  async save() {
    clicks.push(this);
    return this;
  }

  static async aggregate(pipeline) {
    // Simple implementation for the analytics query
    if (pipeline && pipeline.length > 0) {
      const matchStage = pipeline.find(stage => stage.$match);
      const groupStage = pipeline.find(stage => stage.$group);
      const sortStage = pipeline.find(stage => stage.$sort);

      if (matchStage && groupStage) {
        const { alias, clickedAt } = matchStage.$match;
        const filteredClicks = clicks.filter(click => {
          const matchAlias = !alias || click.alias === alias;
          const matchDate = !clickedAt || click.clickedAt >= clickedAt.$gte;
          return matchAlias && matchDate;
        });

        const grouped = {};
        filteredClicks.forEach(click => {
          const dateStr = click.clickedAt.toISOString().split('T')[0];
          grouped[dateStr] = (grouped[dateStr] || 0) + 1;
        });

        const result = Object.keys(grouped).map(date => ({
          _id: date,
          count: grouped[date]
        }));

        if (sortStage && sortStage.$sort._id === 1) {
          result.sort((a, b) => a._id.localeCompare(b._id));
        }

        return result;
      }
    }
    return [];
  }

  static async deleteMany() {
    clicks.length = 0;
  }
}

module.exports = Click;
