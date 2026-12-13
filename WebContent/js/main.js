// Bootstrap only: build the control hint, load assets, start the game.
(function(){
	function renderHint(){
		var element = document.getElementById("hud");
		var order = App.settings.hud;
		var parts = [];
		var i, control;

		if (!element){
			return;
		}

		for (i = 0; i < order.length; i++){
			control = App.settings.controls[order[i]];
			if (!control || control.hud === false){
				continue;
			}
			parts.push("<b>" + control.hint + "</b> — " + control.action);
		}

		element.innerHTML = parts.join("&nbsp;&nbsp;·&nbsp;&nbsp;");
	}

	function boot(){
		var canvas = document.getElementById("astronautAnimation");

		renderHint();

		App.Assets.load(App.settings.assets, function(assets){
			App.Game.start(canvas, assets);
		});
	}

	if (document.readyState === "loading"){
		document.addEventListener("DOMContentLoaded", boot, false);
	} else {
		boot();
	}
})();
