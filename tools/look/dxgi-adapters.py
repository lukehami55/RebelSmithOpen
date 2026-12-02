"""Read DXGI adapter names and their locally unique IDs without changing device preferences."""
import ctypes as c
import json
import uuid

class Luid(c.Structure):
    _fields_=[("low",c.c_uint32),("high",c.c_int32)]

class Desc(c.Structure):
    _fields_=[("name",c.c_wchar*128),("vendor",c.c_uint32),("device",c.c_uint32),("subsystem",c.c_uint32),("revision",c.c_uint32),("dedicatedVideo",c.c_size_t),("dedicatedSystem",c.c_size_t),("sharedSystem",c.c_size_t),("luid",Luid),("flags",c.c_uint32)]

def method(obj,idx,*params):
    table=c.cast(obj,c.POINTER(c.POINTER(c.c_void_p))).contents
    return c.WINFUNCTYPE(c.c_long,c.c_void_p,*params)(table[idx])

factory=c.c_void_p()
iid=(c.c_ubyte*16).from_buffer_copy(uuid.UUID("770aae78-f26f-4dba-a829-253c83d1b387").bytes_le)
hr=c.windll.dxgi.CreateDXGIFactory1(c.byref(iid),c.byref(factory))
if hr: raise OSError(hr)
items=[]
for i in range(32):
    adapter=c.c_void_p()
    hr=method(factory,12,c.c_uint,c.POINTER(c.c_void_p))(factory,i,c.byref(adapter))
    if hr: break
    desc=Desc();hr=method(adapter,10,c.POINTER(Desc))(adapter,c.byref(desc))
    if hr: raise OSError(hr)
    items.append(dict(name=desc.name,vendor=desc.vendor,device=desc.device,software=bool(desc.flags&2),argument=f"{desc.luid.high},{desc.luid.low}"))
    method(adapter,2)(adapter)
method(factory,2)(factory)
print(json.dumps(items))
