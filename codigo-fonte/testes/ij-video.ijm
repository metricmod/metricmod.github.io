// Pilha TIFF com tempo entre quadros e Plot Z-axis Profile no ImageJ (referência de e2e-video.py).
dir=File.getParent(getInfo("macro.filepath"))+"/video/";
run("Image Sequence...", "dir=["+dir+"fr/] sort");
Stack.setFrameInterval(0.04); Stack.setTUnit("sec");
run("Properties...", "frame=0.04");
saveAs("Tiff", dir+"pilha.tif");
s="";
rois=newArray("rect","oval");
for(i=0;i<2;i++){
  if(i==0) makeRectangle(255,185,30,30); else makeOval(30,40,60,45);
  run("Plot Z-axis Profile"); Plot.getValues(x,y); close();
  s=s+rois[i]; for(k=0;k<y.length;k++) s=s+","+d2s(y[k],6); s=s+"\n";
}
File.saveString(s, dir+"ij_zprofile.csv");
