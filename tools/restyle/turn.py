# Taking turns with the other jobs on this machine: one file, at most 15 minutes each.
import os,time,datetime,atexit,signal
B=os.path.join(os.environ.get('QA_HOME',os.path.expanduser('~/qa')),'BUSY');ME=f'x3-restyle {os.getpid()} '
def free():
    try:
        if open(B).read().startswith(ME): os.remove(B)
    except OSError: pass
atexit.register(free);signal.signal(signal.SIGTERM,lambda *a:os._exit(free() or 1))
since=0
def take():
    global since
    while True:
        try:
            f=os.open(B,os.O_CREAT|os.O_EXCL|os.O_WRONLY);os.write(f,(ME+datetime.datetime.now(datetime.UTC).isoformat()+'\n').encode());os.close(f);since=time.time();return
        except FileExistsError:
            try:
                t=open(B).read().split()
                if t and t[0]=='x3-restyle':
                    try: os.kill(int(t[1]),0)
                    except ProcessLookupError: os.remove(B);continue
            except (OSError,ValueError,IndexError): pass
            time.sleep(.5)
def pause(limit=12*60,rest=40):
    'Between two pieces of work: gives the turn away when it has been held long enough.'
    if time.time()-since>limit: free();time.sleep(rest);take()
