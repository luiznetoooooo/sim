
;(function(){var c=Players3D.create;Players3D.create=function(o){var p=c(o);(window.PL=window.PL||[]).push({p:p,o:o});var u=p.update;p.update=function(v,m,dt,cam){window.VDT=dt;u.call(p,v,m,dt,cam);if(window.MED&&p.root.visible)MED(p,v,dt,o)};return p}})();
