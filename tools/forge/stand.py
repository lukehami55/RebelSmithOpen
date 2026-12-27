import classes,subprocess,sys
n=sys.argv[1];p=classes.CLASSES[n];subprocess.run([sys.executable,'wheels.py','out/w.msh',f'out/{n}w.msh',str(p['axles'][0]),str(p['axles'][1]),str(p['R']),str(p['hw']+p['flare']*.8-.006)],check=True)
