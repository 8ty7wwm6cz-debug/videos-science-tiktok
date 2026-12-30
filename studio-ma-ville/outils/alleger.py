import onnx,numpy as np,sys,collections
from onnx import numpy_helper as nh,helper,TensorProto as T
src,dst,mode=sys.argv[1:4]
m=onnx.load(src);g=m.graph;print(src.split('/')[-1],collections.Counter(n.op_type for n in g.node).most_common(8),[o.version for o in m.opset_import])
use=collections.defaultdict(list)
for n in g.node:
    for i,x in enumerate(n.input): use[x].append((n,i))
new=[];nodes=[];tot=0
for t in g.initializer:
    if t.data_type!=T.FLOAT or np.prod(t.dims)<2048: new.append(t);continue
    a=nh.to_array(t);u=use[t.name]
    if mode=='16' or a.ndim<2 or not all(n.op_type in('MatMul','Conv','ConvTranspose','Gemm','Gather') and i in(0,1) for n,i in u):
        if mode=='32': new.append(t);continue
        new.append(nh.from_array(a.astype('float16'),t.name+'_h'));nodes.append(helper.make_node('Cast',[t.name+'_h'],[t.name],to=T.FLOAT));continue
    ax=a.ndim-1 if u[0][0].op_type=='MatMul' else 0
    r=tuple(i for i in range(a.ndim) if i!=ax);s=(np.abs(a).max(r)/127).astype('float32');s[s==0]=1
    sh=[1]*a.ndim;sh[ax]=-1;q=np.clip(np.round(a/s.reshape(sh)),-127,127).astype('int8')
    new+=[nh.from_array(q,t.name+'_q'),nh.from_array(s,t.name+'_s'),nh.from_array(np.zeros(len(s),'int8'),t.name+'_z')]
    nodes.append(helper.make_node('DequantizeLinear',[t.name+'_q',t.name+'_s',t.name+'_z'],[t.name],axis=ax))
del g.initializer[:];g.initializer.extend(new);old=list(g.node);del g.node[:];g.node.extend(nodes+old);onnx.save(m,dst)
