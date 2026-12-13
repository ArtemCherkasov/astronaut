// Platformer collision, shared by every entity so enemies and pickups get the
// same one-way slab behaviour as the player.
App.Physics = {
	// The platform with the highest surface under this point (or null).
	surfaceBelow: function(platforms, centerX, feetY){
		var best = null;
		var i, platform;

		for (i = 0; i < platforms.length; i++){
			platform = platforms[i];
			if (centerX < platform.x || centerX > platform.x + platform.width){
				continue;
			}
			if (platform.y < feetY - 1){
				continue;
			}
			if (best === null || platform.y < best.y){
				best = platform;
			}
		}

		return best;
	},

	// Applies gravity and lands the entity on the first surface it crossed.
	// Landing is a swept test against the previous bottom edge, so a fast fall
	// can never tunnel through a slab. Returns the platform landed on, or null.
	stepVertical: function(entity, dt, world){
		var previousBottom = entity.bottom();
		var edgeInset = entity.edgeInset || 0;
		var best = null;
		var i, platform;

		entity.vy = Math.min(entity.vy + world.gravity * dt, world.terminalFallSpeed);
		entity.y += entity.vy * dt;

		if (entity.y < world.ceilingY){
			entity.y = world.ceilingY;
			if (entity.vy < 0){
				entity.vy = 0;
			}
		}

		if (entity.vy >= 0){
			for (i = 0; i < world.platforms.length; i++){
				platform = world.platforms[i];
				if (entity.bottom() < platform.y){
					continue;							// surface not reached yet
				}
				if (platform.oneWay && previousBottom > platform.y){
					continue;							// came from below: pass through
				}
				if (entity.overlapX(platform) < edgeInset){
					continue;							// walked off the edge
				}
				if (best === null || platform.y < best.y){
					best = platform;
				}
			}
		}

		if (best !== null){
			entity.y = best.y - entity.height;
			entity.vy = 0;
			return best;
		}

		if (entity.bottom() > world.floorY){
			entity.y = world.floorY - entity.height;
			entity.vy = 0;
		}

		return null;
	},

	// Pushes the entity just below the surface it currently stands on, so the
	// next swept test starts below that slab and drops through it.
	dropThrough: function(entity, nudge, initialSpeed){
		entity.y += nudge;
		entity.vy = Math.max(entity.vy, initialSpeed);
	}
};
