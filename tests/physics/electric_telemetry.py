import argparse
from playwright.sync_api import sync_playwright
parser = argparse.ArgumentParser()
parser.add_argument("--base-url", default="http://127.0.0.1:8177/")
parser.add_argument("--channel", default="msedge")
args = parser.parse_args()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=args.channel)
    page=browser.new_page()
    page.goto(args.base_url.rstrip("/") + "/game/replays/")
    traces=page.evaluate("""async () => {
      const engine=await import('../physics/engine.js');
      const {normalizeSpec}=await import('../car_builder/model_spec/normalize.js');
      const base=await (await fetch('../data/bugatti_chiron.json')).json();
      engine.addCarData("car_presets.json", await (await fetch('../data/car_presets.json')).text());
      return ['simple','multi-motor'].map(mode=>{
        const spec=structuredClone(base.spec || base);
        spec.engine.configuration.layout='electric';
        spec.engine.motorType='electric';
        spec.engine.builderUiMode=mode;
        spec.engine.ev={...spec.engine.ev,powertrainMode:'electric',baseRpm:3500,maxRpm:14000,batteryCapacityKWh:110};
        spec.engine.powerUnitCount=mode==='multi-motor'?2:1;
        spec.engine.powerUnits=Array.from({length:spec.engine.powerUnitCount},()=>({type:'electric',drivenWheels:2,driveTarget:'front'}));
        const id='ev-'+mode;
        engine.addCarData('custom_models/'+id+'.json', JSON.stringify({model_id:id,model_name:'EV '+mode,spec:normalizeSpec(spec)}));
        engine.startSeeded(73);
        engine.send(JSON.stringify({type:'init',car:'EV '+mode,custom_model_id:id,init_seq:12}));
        const points=[];
        for(let tick=0;tick<155;tick++){
          engine.send(JSON.stringify({type:'input', throttle:tick<100?.65:0, brake:tick<100?0:.5, forward_cmd:tick<100, race_active:true}));
          const f=JSON.parse(engine.tick());
          if(f.fallback_active || f.engine_mode!=='EV') throw Error(JSON.stringify([mode,f.engine_mode,f.fallback_reason]));
          points.push([tick,f.speed_mps,f.rpm,f.torque_nm,f.hp,f.motor_states.length]);
        }
        return [mode,points];
      });
    }""")
for mode, points in traces:
    max_rpm = max(point[2] for point in points)
    peak_hp = max(point[4] for point in points)
    assert 0 < max_rpm <= 14_000, (mode, max_rpm)
    assert 0 < peak_hp < 500, (mode, peak_hp)
    assert points[99][1] > points[154][1], mode
    assert any(point[4] < 0 for point in points[110:]), mode
    assert all(point[5] == (2 if mode == "multi-motor" else 0) for point in points), mode
    print(f"{mode}: {len(points)} ticks, peak {max_rpm:.1f} RPM and {peak_hp:.1f} hp")

