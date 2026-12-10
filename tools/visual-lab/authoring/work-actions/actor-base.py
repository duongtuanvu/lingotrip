"""Original D04 standing actor definition; executed with Lab authoring primitives."""

def actor(which,phase=None):
    skin,hair,high,jacket,shirt,pants,trim=chardata[which]
    M=lambda name,col,rough=.48:mat(which+' '+name,col,rough)
    sk=M('warm skin',skin,.48); ha=M('hair',hair,.42); hi=M('hair highlight',high,.44)
    ja=M('woven jacket',jacket,.68); sh=M('cotton shirt',shirt,.62); tr=M('edge',trim,.58)
    pa=M('trouser',pants,.64); lip=M('lip','A35D58' if which!='npc' else '83504B')
    blush=M('warm cheek','E49A83' if which!='npc' else 'BC806D')
    t=0 if phase is None else phase
    swing=0 if phase is None else math.cos(t)*.19
    bounce=0 if phase is None else (.018*(1-math.cos(t*2)))
    add('trousers waist',(0,.025,.81+bounce),(.218,.149,.145),pa)
    add('jacket body',(0,.016,1.11+bounce),(.222 if which=='female' else .248,.159,.33),ja)
    if which=='npc':
        for side in [-1,1]:
            line('reflective work-shirt seam',[(side*.146,-.136,1.293+bounce),(side*.154,-.144,1.18+bounce),(side*.152,-.137,.961+bounce)],.014,tr)
        box('zippered radio jacket hem',(0,-.081,.888+bounce),(.267,.112,.056),ja,.023)
    if which=='female':
        for side in [-1,1]:
            line('blazer lapel',[(side*.125,-.116,1.342+bounce),(side*.13,-.172,1.23+bounce),(side*.085,-.179,1.11+bounce)],.019,tr)
            for zz in [1.074,.997]:
                add('brushed blazer buttons',(side*.098,-.174,zz+bounce),(.012,.006,.012),gold)
    add('shirt inset',(0,-.135,1.16+bounce),(.104,.047,.238),sh)
    for sign in (-1,1):
        line('raised jacket edge',[(sign*.105,-.14,1.36+bounce),(sign*.08,-.188,1.18+bounce),(sign*.095,-.163,.88+bounce)],.013,tr)
        line('pocket welt',[(sign*.159,-.129,.99+bounce),(sign*.2,-.106,1.035+bounce)],.008,tr)
        tilt=sign*swing
        limb('sleeve arm',(sign*.225,.02,1.28+bounce),(sign*.306,.023+tilt,1.045+bounce),.094,.102,ja)
        limb('sleeve forearm',(sign*.306,.023+tilt,1.045+bounce),(sign*.32,-.01+tilt,.875+bounce),.079,.082,ja)
        add('cuff',(sign*.32,-.01+tilt,.876+bounce),(.074,.078,.047),tr)
        add('hand',(sign*.327,-.014+tilt,.824+bounce),(.059,.062,.075),sk)
        add('thumb',(sign*.288,-.048+tilt,.824+bounce),(.026,.035,.038),sk)
        # Forward is -Y. One shoe is always flat on z=0.
        yy, lift = (-.055, 0) if phase is None else foot_pose(t / math.tau, offset=0 if sign == -1 else .5)[:2]
        top=(sign*.113,.031,.803+bounce); knee=(sign*.115,yy*.50-.022,.48+lift*.62); shin=(sign*.117,yy+.035,.147+lift)
        limb('trouser upper',top,knee,.105,.11,pa)
        limb('trouser leg',knee,shin,.092,.092,pa)
        box('soft sole',(sign*.117,yy-.045,.047+lift),(.19,.322,.094),off,.038)
        add('sneaker upper',(sign*.117,yy-.048,.111+lift),(.089,.153,.089),ja)
        add('toe panel',(sign*.117,yy-.153,.097+lift),(.074,.057,.048),tr)
        for q in (-.068,-.093): line('lace',[(sign*.117-.032,yy+q,.17+lift),(sign*.117+.031,yy+q-.011,.177+lift)],.0045,off)
    z=bounce
    add('neck',(0,-.01,1.39+z),(.084,.088,.123),sk)
    add('cranium',(0,-.015,1.68+z),(.278,.237,.295),sk)
    add('jaw',(0,-.078,1.532+z),(.225,.179,.172),sk)
    add('sculpted hair base',(0,.026,1.774+z),(.297,.258,.253),ha)
    if which=='female':
        add('tied bob',(0,.185,1.63+z),(.20,.147,.223),ha)
        add('side-swept tied hair',(.215,.143,1.638+z),(.101,.151,.156),ha,(.27,-.39,-.42))
        add('braided taper',(.254,.152,1.515+z),(.069,.106,.094),hi,(.19,-.33,-.24))
        add('small tie',(.237,.135,1.581+z),(.071,.058,.026),tr)
        add('curved left curtain',(-.224,-.089,1.721+z),(.075,.154,.172),ha,(.29,-.13,-.11))
        add('curved right curtain',(.237,-.082,1.685+z),(.062,.129,.155),ha,(.21,.12,.15))
    for sign in (-1,1):
        add('ear',(sign*.274,-.018,1.633+z),(.043,.066,.081),sk)
        add('inner ear',(sign*.297,-.039,1.633+z),(.016,.043,.049),blush)
        if which=='female': add('small ear stud',(sign*.299,-.052,1.586+z),(.016,.012,.015),gold)
        add('temple hair',(sign*.243,.034,1.718+z),(.067,.171,.122),ha)
        x=sign*.102
        add('eye white',(x,-.229,1.669+z),(.060,.030,.041),white,(0,0,sign*.20))
        add('iris',(x+.008,-.252,1.665+z),(.038,.014,.038),iris)
        add('pupil',(x+.012,-.263,1.665+z),(.020,.008,.025),eye)
        add('warm eye light',(x+.006,-.271,1.679+z),(.009,.004,.009),white)
        line('upper lash',[(x-.053,-.23,1.680+z),(x,-.253,1.710+z),(x+.053,-.226,1.687+z)],.005,ha)
        line('brow',[(x-.043,-.225,1.751+z),(x,-.245,1.762+z),(x+.043,-.228,1.754+z)],.010,ha)
    add('nose bridge',(0,-.237,1.602+z),(.038,.047,.048),sk)
    add('nose tip',(0,-.270,1.588+z),(.031,.025,.024),sk)
    line('quiet smile',[(-.035,-.237,1.535+z),(.002,-.249,1.526+z),(.035,-.237,1.537+z)],.006,lip)
    tilt=.36 if which=='female' else -.35 if which=='npc' else .48
    for i in range(5):
        xx=(i-2)*.073
        if which=='female':
            add('curtain bangs',(xx,-.165+i*.015,1.891+z-.026*abs(i-2)),(.113,.090,.061),ha if i%2 else hi,(0,tilt+(.073*i),0))
        elif which=='npc':
            add('side-parted short crop',(xx,-.126+i*.009,1.901+z-.030*abs(i-2)),(.11,.10,.052),ha,(0,-.34,.17))
        else:
            add('sculpted sweeping fringe',(xx,-.148+i*.009,1.898+z-.038*abs(i-2)),(.118,.097,.070),ha if i%2 else hi,(0,tilt+(.055*i),0))
    if which=='npc':
        box('attendant name badge',(-.145,-.13,1.194+z),(.084,.012,.031),off,.005,-.15)
        box('attendant radio',(.17,-.109,1.169+z),(.047,.042,.083),black,.009,.18)
        line('radio aerial',[(.18,-.12,1.19+z),(.19,-.12,1.26+z)],.006,black)

