import * as THREE from './vendor/three.module.js';

// The display texture keeps every source pixel. A separate small mask is used
// only for hit testing and contour construction, never for the visible artwork.
export function registerPaper(image, bounds, renderer) {
  const [left, top, right, bottom] = bounds;
  const width = right - left, height = bottom - top;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  canvas.getContext('2d').drawImage(image, left, top, width, height, 0, 0, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const maskSize = 512, maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskCanvas.height = maskSize;
  const ctx = maskCanvas.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(canvas, 0, 0, maskSize, maskSize);
  const pixels = ctx.getImageData(0, 0, maskSize, maskSize).data;
  const n = 384, values = new Float32Array((n + 1) ** 2);
  const sample = (x, y) => (Math.min(maskSize-1, Math.round(y/n*(maskSize-1)))*maskSize + Math.min(maskSize-1, Math.round(x/n*(maskSize-1))))*4;
  for (let y=0;y<=n;y++) for (let x=0;x<=n;x++) values[y*(n+1)+x] = pixels[sample(x,y)+3]/255;
  const vertices=[], colors=[], color=new THREE.Color();
  function wall(p,q,x,y,gx,gy) {
    // A subpixel inset hides differences between the texture's filtered alpha
    // and the sampled contour, avoiding bright fringes and dark edge speckles.
    const length=Math.hypot(gx,gy)||1,ix=gx/length*.45,iy=gy/length*.45;
    const x1=(p[0]+ix)/n-.5,x2=(q[0]+ix)/n-.5,y1=1-(p[1]+iy)/n,y2=1-(q[1]+iy)/n;
    vertices.push(x1,y1,-.5,x2,y2,-.5,x2,y2,.5,x1,y1,-.5,x2,y2,.5,x1,y1,.5);
    const px=Math.round((p[0]+q[0])/2/n*(maskSize-1)),py=Math.round((p[1]+q[1])/2/n*(maskSize-1));
    let best=-Infinity,k=sample(x,y);
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const sx=Math.max(0,Math.min(maskSize-1,px+dx)),sy=Math.max(0,Math.min(maskSize-1,py+dy)),index=(sy*maskSize+sx)*4;
      const score=pixels[index+3]-(dx*dx+dy*dy)*4;
      if(score>best){best=score;k=index;}
    }
    color.setRGB(pixels[k]/255,pixels[k+1]/255,pixels[k+2]/255,THREE.SRGBColorSpace);
    for(let i=0;i<6;i++) colors.push(color.r,color.g,color.b);
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],vs=corners.map(([cx,cy])=>values[cy*(n+1)+cx]),cross=[];
    for(let j=0;j<4;j++) {
      const k=(j+1)%4;
      if((vs[j]>.48)===(vs[k]>.48)) continue;
      const t=(.48-vs[j])/(vs[k]-vs[j]);
      cross.push([corners[j][0]+(corners[k][0]-corners[j][0])*t,corners[j][1]+(corners[k][1]-corners[j][1])*t]);
    }
    const gx=(vs[1]+vs[2]-vs[0]-vs[3])*.5,gy=(vs[2]+vs[3]-vs[0]-vs[1])*.5;
    if(cross.length>=2) wall(cross[0],cross[1],x,y,gx,gy);
    if(cross.length===4) wall(cross[2],cross[3],x,y,gx,gy);
  }
  const edgeGeometry=new THREE.BufferGeometry();
  edgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  edgeGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  edgeGeometry.computeVertexNormals();
  return {texture, edgeGeometry, pixels, maskSize, width, height, ratio:width/height};
}

export function makePaperCard(asset, width, height, thickness=.07, shear=0) {
  const group=new THREE.Group();
  const geometry=new THREE.PlaneGeometry(width,height,Math.max(2,Math.ceil(width*8)),Math.max(2,Math.ceil(height*5)));
  geometry.translate(0,height/2,0);
  if(shear) { const p=geometry.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+p.getY(i)/height*shear);geometry.computeVertexNormals(); }
  // The artwork is already shaded: keep its authored colors, and let the
  // physical side walls, page shadows and fold supports provide the 3D light.
  const faceMaterial=new THREE.MeshBasicMaterial({map:asset.texture,alphaTest:.48,alphaToCoverage:false,side:THREE.FrontSide,toneMapped:false});
  const face=new THREE.Mesh(geometry,faceMaterial);face.position.z=thickness/2+.0005;face.castShadow=true;
  face.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:asset.texture,alphaTest:.48,side:THREE.DoubleSide});group.add(face);
  const back=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:asset.texture,alphaTest:.48,alphaToCoverage:false,side:THREE.BackSide,color:'#eee8d4',toneMapped:false}));back.position.z=-thickness/2;group.add(back);
  let edgeGeometry=asset.edgeGeometry;
  if(shear){edgeGeometry=edgeGeometry.clone();const p=edgeGeometry.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+p.getY(i)*shear/width);edgeGeometry.computeVertexNormals();}
  const edge=new THREE.Mesh(edgeGeometry,new THREE.MeshBasicMaterial({color:'#e2dac5',vertexColors:true,side:THREE.DoubleSide,toneMapped:false}));edge.scale.set(width,height,thickness);group.add(edge);
  return {group,face};
}

export function opaqueAt(asset,uv) {
  const n=asset.maskSize,x=Math.max(0,Math.min(n-1,Math.floor(uv.x*n))),y=Math.max(0,Math.min(n-1,Math.floor((1-uv.y)*n)));
  return asset.pixels[(y*n+x)*4+3] > 125;
}
