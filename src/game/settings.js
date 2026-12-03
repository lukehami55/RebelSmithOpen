// Quality tiers, read once when the game is created (nothing adapts during play).
export const TIERS={
  low:{traffic:.6,people:.5,detail:.6,fleet:.8,lights:false},
  balanced:{traffic:1,people:1,detail:1,fleet:1,lights:false},
  high:{traffic:1.5,people:1.6,detail:1.5,fleet:1.35,lights:true},
};
export const tierOf=name=>TIERS[name] ?? TIERS.balanced;
