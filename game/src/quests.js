// Parcel-delivery quest chain: pick up at the depot, deliver to landmarks, earn coins against the clock.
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
export class QuestChain {
  constructor() {
    this.stage = 'pickup'; // pickup -> deliver -> pickup …
    this.stopIndex = 0;
    this.coins = 0;
    this.delivered = 0;
    this.timeLeft = 0;
    this.lastReward = 0;
  }
  get target() {
    return this.stage === 'pickup' ? landmarkById('depot') : landmarkById(STOPS[this.stopIndex % STOPS.length]);
  }
  get title() {
    return this.stage === 'pickup' ? 'Pick up the next parcel' : `Deliver: ${NOTES[this.target.id]}`;
  }
  distanceTo(x, z) { return distance2D(x, z, this.target.x, this.target.z); }
  update(dt, x, z) {
    if (this.stage === 'deliver') this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.distanceTo(x, z) > 7.5) return null;
    if (this.stage === 'pickup') {
      this.stage = 'deliver';
      const t = this.target;
      this.timeLeft = Math.round(45 + distance2D(0, 78, t.x, t.z) / 3.2);
      return { kind: 'pickup', text: `Parcel loaded — ride to ${t.name}!` };
    }
    const speedBonus = Math.round(this.timeLeft);
    this.lastReward = 40 + speedBonus;
    this.coins += this.lastReward;
    this.delivered++;
    this.stopIndex++;
    this.stage = 'pickup';
    return { kind: 'delivered', text: `Delivered! +${this.lastReward} coins (speed bonus ${speedBonus})` };
  }
  routeStops() { return LANDMARKS; }
}
