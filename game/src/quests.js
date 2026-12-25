// Courier career: parcel deliveries alternate with landmark time trials. Coins buy
// scooter upgrades, XP raises the courier level, and Level 5 earns "Master Courier".
import { LANDMARKS, landmarkById, distance2D } from './config.js';

const STOPS = ['windmill', 'lighthouse', 'castle', 'lake', 'observatory', 'farm', 'harbor'];
const NOTES = {
  windmill: 'Flour sacks for the Golden Windmill',
  lighthouse: 'Lamp oil for the Lantern Lighthouse',
  castle: 'Royal scrolls for Highwatch Castle',
  lake: 'Picnic hamper for Mirror Lake Pier',
  observatory: 'Star charts for the Observatory',
  farm: 'Seed packets for Sunberry Farm',
  harbor: 'Sailcloth for Moth Harbor',
};
export const UPGRADE_COSTS = [80, 160, 280]; // scooter Lv1..3, each +speed
export const MASTER_LEVEL = 5;
export const TOTAL_STARS = 42;

export class QuestChain {
  constructor() {
    this.stage = 'pickup'; // pickup -> deliver -> trial -> pickup -> deliver -> trial …
    this.stopIndex = 0;
    this.jobIndex = 0;     // even jobs are parcels, odd jobs are time trials
    this.coins = 0;
    this.delivered = 0;
    this.trialsWon = 0;
    this.timeLeft = 0;
    this.lastReward = 0;
    this.xp = 0;
    this.stars = 0;
    this.scooterLevel = 0;
    this.master = false;
  }
  get level() { return Math.min(9, 1 + Math.floor(this.xp / 100)); }
  get xpInLevel() { return this.xp % 100; }
  get target() {
    return this.stage === 'pickup' ? landmarkById('depot') : landmarkById(STOPS[this.stopIndex % STOPS.length]);
  }
  get title() {
    if (this.stage === 'pickup') return 'Pick up the next parcel';
    if (this.stage === 'trial') return `⏱ Time trial: race to ${this.target.name}`;
    return `Deliver: ${NOTES[this.target.id]}`;
  }
  get upgradeCost() { return this.scooterLevel < UPGRADE_COSTS.length ? UPGRADE_COSTS[this.scooterLevel] : null; }
  distanceTo(x, z) { return distance2D(x, z, this.target.x, this.target.z); }

  gainXp(amount) { // returns a level-up note (or the Master Courier ending) when earned
    const before = this.level;
    this.xp += amount;
    if (this.level <= before) return '';
    if (this.level >= MASTER_LEVEL && !this.master) {
      this.master = true;
      return 'master';
    }
    return ` · ⭐ Level ${this.level}!`;
  }
  addStar() { // collectible golden star: coins + a little XP
    this.stars++;
    this.coins += 10;
    const note = this.gainXp(4);
    return note === 'master' ? 'master' : note;
  }
  tryUpgrade() {
    const cost = this.upgradeCost;
    if (cost === null) return { kind: 'info', text: '🛵 Scooter is already max level (Lv3)!' };
    if (this.coins < cost)
      return { kind: 'info', text: `🛵 Scooter Lv${this.scooterLevel + 1} needs ${cost} coins — you have ${this.coins}` };
    this.coins -= cost;
    this.scooterLevel++;
    return { kind: 'upgrade', text: `🛵 Scooter upgraded to Lv${this.scooterLevel} — top speed up! (-${cost} coins)` };
  }
  startTrial(fromX, fromZ) {
    this.stage = 'trial';
    const t = this.target;
    // Par time assumes a brisk scooter ride with corners; beating it pays per second left.
    this.timeLeft = Math.round(18 + distance2D(fromX, fromZ, t.x, t.z) / 4.6);
    return { kind: 'pickup', text: `⏱ Time trial! Reach ${t.name} in ${this.timeLeft}s` };
  }
  finishJob(x, z, reward, xp, text) {
    this.lastReward = reward;
    this.coins += reward;
    const note = this.gainXp(xp);
    this.jobIndex++;
    this.stopIndex++;
    if (this.jobIndex % 2 === 1) { // next job is a time trial, starting right here
      const trial = this.startTrial(x, z);
      return { kind: 'delivered', text: `${text}${note === 'master' ? '' : note} — ${trial.text}`, master: note === 'master' };
    }
    this.stage = 'pickup';
    return { kind: 'delivered', text: text + (note === 'master' ? '' : note), master: note === 'master' };
  }
  update(dt, x, z) {
    if (this.stage !== 'pickup') this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.distanceTo(x, z) > 7.5) return null;
    if (this.stage === 'pickup') {
      this.stage = 'deliver';
      const t = this.target;
      this.timeLeft = Math.round(45 + distance2D(0, 78, t.x, t.z) / 3.2);
      return { kind: 'pickup', text: `Parcel loaded — ride to ${t.name}!` };
    }
    if (this.stage === 'trial') {
      const won = this.timeLeft > 0;
      if (won) this.trialsWon++;
      const reward = won ? 50 + Math.round(this.timeLeft) * 2 : 15;
      return this.finishJob(x, z, reward, won ? 45 : 15,
        won ? `🏁 Trial beaten! +${reward} coins` : `🏁 Trial finished late — +${reward} coins`);
    }
    const speedBonus = Math.round(this.timeLeft);
    this.delivered++;
    return this.finishJob(x, z, 40 + speedBonus, 35,
      `Delivered! +${40 + speedBonus} coins (speed bonus ${speedBonus})`);
  }
  routeStops() { return LANDMARKS; }
  serialize(collectedIds) {
    return { coins: this.coins, xp: this.xp, delivered: this.delivered, trialsWon: this.trialsWon,
      stars: this.stars, scooterLevel: this.scooterLevel, stopIndex: this.stopIndex,
      jobIndex: this.jobIndex, master: this.master, collectedIds };
  }
  restore(save) {
    if (!save || typeof save !== 'object') return;
    for (const k of ['coins', 'xp', 'delivered', 'trialsWon', 'stars', 'scooterLevel', 'stopIndex', 'jobIndex'])
      if (Number.isFinite(save[k])) this[k] = Math.max(0, Math.floor(save[k]));
    this.scooterLevel = Math.min(this.scooterLevel, UPGRADE_COSTS.length);
    this.master = !!save.master || this.level >= MASTER_LEVEL;
    if (this.jobIndex % 2) this.jobIndex--; // a pending trial resumes as a parcel job
    this.stage = 'pickup'; // always resume at the depot, mid-job state is not saved
  }
}
