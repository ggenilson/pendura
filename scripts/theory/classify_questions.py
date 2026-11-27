import json,re,collections
Q=json.load(open("data/theory/build/questions_raw.json"))
NONB=[("A (motociclos)",r'motociclo|ciclomotor|capacete|motocicl'),("C/D (pesados)",r'pesad|autocarro|tacógrafo|semi-reboque|articulad|passageiros (?:do|de) autocarro'),("T (tratores)",r'trator|tractor|agrícola'),("E (reboques)",r'reboque|conjunto de veículos')]
TOPICS=[("alcohol_drugs",r'álcool|alcool|estupefac|droga|medicament|sonolên|fadiga|cansaço'),
("signs",r'\bsinal\b|sinais|sinalização|marca(s)? rodovi|linha (contínua|descontínua)|semáfor|luz (vermelha|amarela|verde)'),
("priority",r'prioridade|ceder a passagem|cedência'),
("speed",r'velocidade|km/h'),
("overtaking",r'ultrapass'),
("parking_stopping",r'estacion|paragem|parar'),
("roundabouts_junctions",r'rotunda|cruzamento|entroncamento'),
("lights",r'luzes|médios|máximos|nevoeiro|faróis'),
("vulnerable_users",r'peão|peões|velocípede|criança|idos|vulnerá'),
("motorway",r'auto-estrada|autoestrada|via reservada a automóveis'),
("vehicle_mechanics",r'pneu|travão|travões|óleo|bateria|motor|embraiagem|direcção|direção|suspensão|avaria|luz avisadora|combustível'),
("safety_equipment",r'cinto|triângulo|colete|retenção|airbag'),
("accidents_first_aid",r'acidente|feridos|socorro|112'),
("law_fines",r'coima|contraordena|inibição|pontos|carta de condução|seguro|documento'),
("eco_driving",r'económic|ecológic|consumo|emiss'),
("defensive_driving",r'distância de segurança|antecipa|tempo de reacção|tempo de reação|visibilidade|chuva|piso'),
("vision_perception",r'visão|campo visual')]
out=[]
for q in Q:
    full=q["text"]+" "+" ".join(o["text"] for o in q["options"])
    cats=[c for c,r in NONB if re.search(r,full,re.I)]
    topics=[t for t,r in TOPICS if re.search(r,full,re.I)] or ["general"]
    q2=dict(q); q2["options"]=[{"key":o["key"],"text":o["text"].strip()} for o in q["options"]]
    q2["applies_to_b"]=not cats; q2["other_categories"]=cats; q2["topics"]=topics
    q2["correct_option"]=None; q2["answer_status"]="unknown"; q2["explanation"]=None
    out.append(q2)
json.dump(out,open("data/theory/build/questions.json","w"),ensure_ascii=False,indent=1)
print(len(out),"B",sum(q["applies_to_b"] for q in out))
print(collections.Counter(t for q in out if q["applies_to_b"] for t in q["topics"]).most_common())
