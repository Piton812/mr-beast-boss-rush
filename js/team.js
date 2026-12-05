/* ============================================================================
   team.js — наём постоянной команды NPC и её пассивные способности.
   ========================================================================== */
window.MB = window.MB || {};

MB.Team = {
  RARE_RARITIES: ['epic', 'mythic', 'legendary', 'ultra'],

  defs() {
    return (MB.Data && MB.Data.team) || {};
  },

  ensureProfile(profile) {
    if (!profile) return profile;
    const defs = this.defs();
    const valid = Object.keys(defs);
    if (!Array.isArray(profile.team)) profile.team = [];
    profile.team = profile.team.filter(function (id, index, list) {
      return valid.indexOf(id) >= 0 && list.indexOf(id) === index;
    });
    return profile;
  },

  has(profile, id) {
    if (!profile || !Array.isArray(profile.team)) return false;
    return profile.team.indexOf(id) >= 0;
  },

  member(id) {
    return this.defs()[id] || null;
  },

  cost(id) {
    const member = this.member(id);
    return member ? Math.max(0, Number(member.cost) || 0) : 0;
  },

  value(profile, key) {
    if (!profile) return 0;
    let total = 0;
    const defs = this.defs();
    (profile.team || []).forEach(function (id) {
      const member = defs[id];
      if (member && member.effects && member.effects[key] != null) {
        total += Number(member.effects[key]) || 0;
      }
    });
    return total;
  },

  hire(profile, id) {
    this.ensureProfile(profile);
    const member = this.member(id);
    if (!member) return { ok: false, reason: 'unknown', member: null };
    if (this.has(profile, id)) return { ok: false, reason: 'owned', member: member };
    const price = Math.max(0, Number(member.cost) || 0);
    const wallet = Math.max(0, parseInt(profile.wallet, 10) || 0);
    if (wallet < price) {
      return { ok: false, reason: 'money', member: member, missing: price - wallet };
    }
    profile.wallet = wallet - price;
    profile.spent = Math.max(0, parseInt(profile.spent, 10) || 0) + price;
    profile.team.push(id);
    return { ok: true, member: member, price: price, wallet: profile.wallet };
  },

  applyToPlayer(player, profile) {
    if (!player) return;
    player.teamDodge = this.value(profile, 'dodgeChance');
    player.bowMul = 1 + this.value(profile, 'bowDamage');
  },

  rareDropMultiplier(profile) {
    return 1 + this.value(profile, 'rareDrop');
  },

  isRare(item) {
    return !!(item && this.RARE_RARITIES.indexOf(item.rarity) >= 0);
  }
};
