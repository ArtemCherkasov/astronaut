// Minimal browser stubs so the game can be driven from Node without a browser.
// Every stub mirrors exactly the API surface the game code touches.

var listeners = {};
var queue = [];
var drawCalls = [];
var state = { now: 0 };

function makeGradient(){
	return { addColorStop: function(){} };
}

var ctx = {
	imageSmoothingEnabled: true,
	fillStyle: "",
	save: function(){},
	restore: function(){},
	translate: function(){},
	scale: function(){},
	beginPath: function(){},
	ellipse: function(){},
	fill: function(){},
	fillRect: function(){},
	createRadialGradient: makeGradient,
	clearRect: function(){},
	drawImage: function(image){
		var args = Array.prototype.slice.call(arguments, 1);
		args.push(image.width, image.height);
		drawCalls.push(args);
	}
};

var canvas = {
	width: 0,
	height: 0,
	getContext: function(){
		return ctx;
	}
};

global.window = {
	addEventListener: function(type, handler){
		if (!listeners[type]){
			listeners[type] = [];
		}
		listeners[type].push(handler);
	},
	removeEventListener: function(type, handler){
		var handlers = listeners[type] || [];
		var index = handlers.indexOf(handler);
		if (index !== -1){
			handlers.splice(index, 1);
		}
	},
	dispatch: function(type, event){
		var handlers = (listeners[type] || []).slice();
		for (var i = 0; i < handlers.length; i++){
			handlers[i](event);
		}
	}
};

global.document = {
	readyState: "complete",
	addEventListener: function(){},
	// Only the canvas exists; main.js skips the hint when #hud is missing.
	getElementById: function(id){
		return id === "astronautAnimation" ? canvas : null;
	}
};

// Images never fire onload, so Assets.load() stays pending and the harness
// boots the game itself with fake assets.
global.Image = function(){
	this.width = 0;
	this.height = 0;
	this.complete = false;
	this.src = "";
};

global.requestAnimationFrame = function(callback){
	queue.push(callback);
	return queue.length;
};

module.exports = {
	canvas: canvas,
	ctx: ctx,
	drawCalls: drawCalls,
	queue: queue,
	state: state,
	key: function(code, down){
		global.window.dispatch(down ? "keydown" : "keyup", {
			keyCode: code,
			preventDefault: function(){}
		});
	},
	step: function(frames){
		for (var i = 0; i < frames; i++){
			var batch = queue.slice();
			queue.length = 0;
			state.now += 1000 / 60;
			for (var j = 0; j < batch.length; j++){
				batch[j](state.now);
			}
		}
	},
	resetDrawCalls: function(){
		drawCalls.length = 0;
	}
};
