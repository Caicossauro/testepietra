import React, { useState, useRef, useEffect } from 'react';
import { PlusCircle, Trash2, Edit2, Save, X, Move, Grid, FileText, Home, Package } from 'lucide-react';

const SistemaOrcamentoMarmore = () => {
  const [materiais, setMateriais] = useState([
    { id: 1, nome: 'Mármore Branco Carrara', comprimento: 3000, altura: 2000, custo: 1500 }
  ]);
  const [orcamentos, setOrcamentos] = useState([]);
  const [orcamentoAtual, setOrcamentoAtual] = useState(null);
  const [tela, setTela] = useState('lista'); // lista, novo-material, orcamento, plano-corte, editar-material
  const [novoMaterial, setNovoMaterial] = useState({ nome: '', comprimento: '', altura: '', custo: '' });
  const [materialEditando, setMaterialEditando] = useState(null);
  const [mostrarModalNovoOrcamento, setMostrarModalNovoOrcamento] = useState(false);
  const [nomeNovoOrcamento, setNomeNovoOrcamento] = useState('');
  const [ambienteSelecionado, setAmbienteSelecionado] = useState(null);
  const [editandoPeca, setEditandoPeca] = useState(null);
  const [pecaArrastando, setPecaArrastando] = useState(null);
  const [chapaDestaque, setChapaDestaque] = useState(null);

  // Função para imprimir o plano de corte (compatível com artifacts)
  const imprimirPlanoCorte = () => {
    alert('🖨️ Função de impressão em desenvolvimento.\n\nEm breve você poderá gerar o PDF do plano de corte!');
  };

  // Criar novo orçamento
  const criarOrcamento = () => {
    setNomeNovoOrcamento(`Orçamento ${new Date().toLocaleDateString()}`);
    setMostrarModalNovoOrcamento(true);
  };

  const confirmarCriacaoOrcamento = () => {
    const novoOrc = {
      id: Date.now(),
      nome: nomeNovoOrcamento.trim() || `Orçamento ${new Date().toLocaleDateString()}`,
      data: new Date().toLocaleDateString(),
      ambientes: [],
      chapas: []
    };
    setOrcamentoAtual(novoOrc);
    setTela('orcamento');
    setMostrarModalNovoOrcamento(false);
    setNomeNovoOrcamento('');
  };

  // Adicionar ambiente
  const adicionarAmbiente = (nome) => {
    if (!nome.trim()) return;
    setOrcamentoAtual({
      ...orcamentoAtual,
      ambientes: [...orcamentoAtual.ambientes, { id: Date.now(), nome, pecas: [] }]
    });
  };

  // Adicionar peça
  const adicionarPeca = (ambienteId, peca) => {
    const novasPecas = [];
    for (let i = 0; i < (peca.quantidade || 1); i++) {
      novasPecas.push({
        ...peca,
        id: Date.now() + i + Math.random(),
        quantidade: 1,
        ambienteId,
        chapaId: null,
        posX: 0,
        posY: 0,
        rotacao: 0 // 0 = normal, 90 = girada 90 graus
      });
    }

    const ambientes = orcamentoAtual.ambientes.map(amb => {
      if (amb.id === ambienteId) {
        return { ...amb, pecas: [...amb.pecas, ...novasPecas] };
      }
      return amb;
    });
    
    const novoOrcamento = { ...orcamentoAtual, ambientes };
    setOrcamentoAtual(novoOrcamento);
    
    // Reorganizar todas as peças
    setTimeout(() => {
      organizarPecasEmChapas(novoOrcamento);
    }, 0);
  };

  // Organizar peças em chapas automaticamente
  const organizarPecasEmChapas = (orcamento) => {
    const todasPecas = orcamento.ambientes.flatMap(amb => amb.pecas);
    const chapas = [];
    const espacamento = 4;

    // Agrupar por material
    const pecasPorMaterial = {};
    todasPecas.forEach(peca => {
      if (!pecasPorMaterial[peca.materialId]) {
        pecasPorMaterial[peca.materialId] = [];
      }
      pecasPorMaterial[peca.materialId].push(peca);
    });

    // Para cada material, organizar em chapas
    Object.keys(pecasPorMaterial).forEach(materialId => {
      const material = materiais.find(m => m.id === parseInt(materialId));
      if (!material) return;

      const pecas = pecasPorMaterial[materialId];
      let chapaAtual = null;

      pecas.forEach(peca => {
        let colocada = false;

        // Tentar colocar nas chapas existentes primeiro
        for (let chapa of chapas.filter(c => c.materialId === parseInt(materialId))) {
          const pos = encontrarPosicaoNaChapa(chapa, peca, material, espacamento);
          if (pos) {
            peca.chapaId = chapa.id;
            peca.posX = pos.x;
            peca.posY = pos.y;
            chapa.pecas.push(peca);
            colocada = true;
            break;
          }
        }

        // Se não coube em nenhuma chapa existente, criar nova
        if (!colocada) {
          const novaChapa = {
            id: Date.now() + Math.random(),
            materialId: parseInt(materialId),
            material,
            pecas: []
          };
          
          peca.chapaId = novaChapa.id;
          peca.posX = espacamento;
          peca.posY = espacamento;
          novaChapa.pecas.push(peca);
          chapas.push(novaChapa);
        }
      });
    });

    // Atualizar ambientes com as peças posicionadas
    const ambientesAtualizados = orcamento.ambientes.map(amb => ({
      ...amb,
      pecas: amb.pecas.map(p => {
        const pecaAtualizada = todasPecas.find(tp => tp.id === p.id);
        return pecaAtualizada || p;
      })
    }));

    setOrcamentoAtual({ ...orcamento, chapas, ambientes: ambientesAtualizados });
  };

  // Encontrar posição para peça na chapa com espaçamento de 4mm
  const encontrarPosicaoNaChapa = (chapa, peca, material, espacamento) => {
    const larguraChapa = material.comprimento;
    const alturaChapa = material.altura;
    
    // Tentar diferentes posições, começando do canto superior esquerdo
    for (let y = espacamento; y + peca.altura + espacamento <= alturaChapa; y += 5) {
      for (let x = espacamento; x + peca.comprimento + espacamento <= larguraChapa; x += 5) {
        // Verificar se não sobrepõe com outras peças (considerando espaçamento de 4mm)
        const sobrepoe = chapa.pecas.some(p => {
          const distanciaX = Math.abs((x + peca.comprimento / 2) - (p.posX + p.comprimento / 2));
          const distanciaY = Math.abs((y + peca.altura / 2) - (p.posY + p.altura / 2));
          const somaLarguras = (peca.comprimento + p.comprimento) / 2 + espacamento;
          const somaAlturas = (peca.altura + p.altura) / 2 + espacamento;
          
          return distanciaX < somaLarguras && distanciaY < somaAlturas;
        });
        
        if (!sobrepoe) {
          return { x, y };
        }
      }
    }
    return null;
  };

  // Calcular totais
  const calcularOrcamento = () => {
    if (!orcamentoAtual) return { subtotal: 0, acabamentos: 0, recortes: 0, total: 0, chapas: [] };

    let totalChapas = 0;
    const chapasPorMaterial = {};

    // Contar chapas por material
    orcamentoAtual.chapas.forEach(chapa => {
      const key = chapa.materialId;
      chapasPorMaterial[key] = (chapasPorMaterial[key] || 0) + 1;
    });

    // Calcular custo das chapas
    Object.keys(chapasPorMaterial).forEach(materialId => {
      const material = materiais.find(m => m.id === parseInt(materialId));
      if (material) {
        totalChapas += material.custo * chapasPorMaterial[materialId];
      }
    });

    let totalAcabamentos = 0;
    let totalRecortes = 0;

    orcamentoAtual.ambientes.forEach(ambiente => {
      ambiente.pecas.forEach(peca => {
        // Acabamentos
        if (peca.esquadria) totalAcabamentos += (peca.esquadria / 1000) * 35;
        if (peca.boleado) totalAcabamentos += (peca.boleado / 1000) * 15;
        if (peca.polimento) totalAcabamentos += (peca.polimento / 1000) * 22;

        // Recortes
        if (peca.cuba) totalRecortes += peca.cuba * 100;
        if (peca.cubaEsculpida) totalRecortes += peca.cubaEsculpida * 630;
        if (peca.cooktop) totalRecortes += peca.cooktop * 150;
        if (peca.recorte) totalRecortes += peca.recorte * 60;
        if (peca.pes) totalRecortes += peca.pes * 200;
      });
    });

    return {
      subtotal: totalChapas,
      acabamentos: totalAcabamentos,
      recortes: totalRecortes,
      total: totalChapas + totalAcabamentos + totalRecortes,
      chapasPorMaterial
    };
  };

  // Calcular orçamento salvo (usa os materiais salvos no orçamento)
  const calcularOrcamentoSalvo = (orc) => {
    let totalChapas = 0;
    const chapasPorMaterial = {};

    // Contar chapas por material
    orc.chapas.forEach(chapa => {
      const key = chapa.materialId;
      chapasPorMaterial[key] = (chapasPorMaterial[key] || 0) + 1;
    });

    // Calcular custo das chapas
    Object.keys(chapasPorMaterial).forEach(materialId => {
      const material = materiais.find(m => m.id === parseInt(materialId));
      if (material) {
        totalChapas += material.custo * chapasPorMaterial[materialId];
      }
    });

    let totalAcabamentos = 0;
    let totalRecortes = 0;

    orc.ambientes.forEach(ambiente => {
      ambiente.pecas.forEach(peca => {
        // Acabamentos
        if (peca.esquadria) totalAcabamentos += (peca.esquadria / 1000) * 35;
        if (peca.boleado) totalAcabamentos += (peca.boleado / 1000) * 15;
        if (peca.polimento) totalAcabamentos += (peca.polimento / 1000) * 22;

        // Recortes
        if (peca.cuba) totalRecortes += peca.cuba * 100;
        if (peca.cubaEsculpida) totalRecortes += peca.cubaEsculpida * 630;
        if (peca.cooktop) totalRecortes += peca.cooktop * 150;
        if (peca.recorte) totalRecortes += peca.recorte * 60;
        if (peca.pes) totalRecortes += peca.pes * 200;
      });
    });

    return {
      subtotal: totalChapas,
      acabamentos: totalAcabamentos,
      recortes: totalRecortes,
      total: totalChapas + totalAcabamentos + totalRecortes,
      chapasPorMaterial
    };
  };

  // Mover peça dentro da mesma chapa (arraste manual)
  const moverPecaNaChapa = (pecaId, chapaId, novaX, novaY) => {
    const ambientesAtualizados = orcamentoAtual.ambientes.map(amb => ({
      ...amb,
      pecas: amb.pecas.map(p => 
        p.id === pecaId ? { ...p, chapaId: chapaId, posX: novaX, posY: novaY } : p
      )
    }));

    const todasPecas = ambientesAtualizados.flatMap(amb => amb.pecas);
    const chapasAtualizadas = orcamentoAtual.chapas.map(chapa => ({
      ...chapa,
      pecas: todasPecas.filter(p => p.chapaId === chapa.id)
    }));

    setOrcamentoAtual({ 
      ...orcamentoAtual, 
      ambientes: ambientesAtualizados, 
      chapas: chapasAtualizadas 
    });
  };

  // Encontrar melhor posição disponível para a peça na chapa
  const encontrarMelhorPosicao = (peca, chapaDestino) => {
    const larguraPeca = peca.rotacao === 90 ? peca.altura : peca.comprimento;
    const alturaPeca = peca.rotacao === 90 ? peca.comprimento : peca.altura;
    const espacamento = 4;
    
    const larguraChapa = chapaDestino.material.comprimento;
    const alturaChapa = chapaDestino.material.altura;
    
    // Verificar se a peça é maior que a chapa
    if (larguraPeca + espacamento * 2 > larguraChapa || 
        alturaPeca + espacamento * 2 > alturaChapa) {
      return null; // Peça não cabe de jeito nenhum
    }
    
    // Tentar posições em um grid de 10mm para performance
    const incremento = 10;
    
    // Tentar primeiro posições próximas ao canto superior esquerdo
    for (let y = espacamento; y + alturaPeca + espacamento <= alturaChapa; y += incremento) {
      for (let x = espacamento; x + larguraPeca + espacamento <= larguraChapa; x += incremento) {
        // Verificar se não sobrepõe outras peças
        const sobrepoe = chapaDestino.pecas.some(p => {
          if (p.id === peca.id) return false;
          
          const larguraOutra = p.rotacao === 90 ? p.altura : p.comprimento;
          const alturaOutra = p.rotacao === 90 ? p.comprimento : p.altura;
          
          const centroNovaX = x + larguraPeca / 2;
          const centroNovaY = y + alturaPeca / 2;
          const centroPecaX = p.posX + larguraOutra / 2;
          const centroPecaY = p.posY + alturaOutra / 2;
          
          const distanciaX = Math.abs(centroNovaX - centroPecaX);
          const distanciaY = Math.abs(centroNovaY - centroPecaY);
          
          const distanciaMinX = (larguraPeca + larguraOutra) / 2 + espacamento;
          const distanciaMinY = (alturaPeca + alturaOutra) / 2 + espacamento;
          
          return distanciaX < distanciaMinX && distanciaY < distanciaMinY;
        });
        
        if (!sobrepoe) {
          return { x, y }; // Encontrou uma posição válida!
        }
      }
    }
    
    return null; // Não encontrou posição disponível
  };

  // Mover peça entre chapas
  const moverPeca = (pecaId, novaChapaId) => {
    // Encontrar a peça
    let pecaMovida = null;
    orcamentoAtual.ambientes.forEach(amb => {
      const peca = amb.pecas.find(p => p.id === pecaId);
      if (peca) pecaMovida = peca;
    });
    
    if (!pecaMovida) {
      alert('❌ Erro: Peça não encontrada.');
      return;
    }
    
    // Encontrar a chapa de destino
    const chapaDestino = orcamentoAtual.chapas.find(c => c.id === novaChapaId);
    if (!chapaDestino) {
      alert('❌ Erro: Chapa de destino não encontrada.');
      return;
    }
    
    // Encontrar a melhor posição disponível
    const posicao = encontrarMelhorPosicao(pecaMovida, chapaDestino);
    
    if (!posicao) {
      const larguraPeca = pecaMovida.rotacao === 90 ? pecaMovida.altura : pecaMovida.comprimento;
      const alturaPeca = pecaMovida.rotacao === 90 ? pecaMovida.comprimento : pecaMovida.altura;
      
      alert(
        '⚠️ Não foi possível mover a peça!\n\n' +
        '❌ Não há espaço disponível na chapa de destino.\n\n' +
        '📏 Dimensões da peça: ' + larguraPeca + ' x ' + alturaPeca + ' mm\n' +
        '📐 Dimensões da chapa: ' + chapaDestino.material.comprimento + ' x ' + chapaDestino.material.altura + ' mm\n\n' +
        '💡 Dica: Tente mover outras peças ou use outra chapa.'
      );
      return;
    }
    
    // Mover a peça para a posição encontrada
    const ambientesAtualizados = orcamentoAtual.ambientes.map(amb => ({
      ...amb,
      pecas: amb.pecas.map(p => 
        p.id === pecaId ? { ...p, chapaId: novaChapaId, posX: posicao.x, posY: posicao.y } : p
      )
    }));

    // Reconstruir as chapas com base nas novas posições
    const todasPecas = ambientesAtualizados.flatMap(amb => amb.pecas);
    const chapasAtualizadas = orcamentoAtual.chapas.map(chapa => ({
      ...chapa,
      pecas: todasPecas.filter(p => p.chapaId === chapa.id)
    }));

    setOrcamentoAtual({ 
      ...orcamentoAtual, 
      ambientes: ambientesAtualizados, 
      chapas: chapasAtualizadas 
    });
    
    // Feedback de sucesso
    alert('✅ Peça movida com sucesso!\n\n📍 Posição: X=' + Math.round(posicao.x) + 'mm, Y=' + Math.round(posicao.y) + 'mm');
  };

  // Atualizar material
  const atualizarMaterial = (materialId, novosDados) => {
    const materiaisAtualizados = materiais.map(m => 
      m.id === materialId ? { ...m, ...novosDados } : m
    );
    setMateriais(materiaisAtualizados);
    
    // Atualizar e reorganizar todos os orçamentos que usam este material
    const orcamentosAtualizados = orcamentos.map(orc => {
      const usaMaterial = orc.chapas.some(ch => ch.materialId === materialId);
      
      if (usaMaterial) {
        // Coletar todas as peças deste material
        const pecasDoMaterial = [];
        orc.ambientes.forEach(amb => {
          amb.pecas.forEach(peca => {
            if (peca.materialId === materialId) {
              pecasDoMaterial.push({ ...peca, chapaId: null }); // Resetar chapa
            }
          });
        });
        
        // Reorganizar peças nas chapas com novo tamanho
        const novasChapas = reorganizarPecasComNovoTamanho(
          pecasDoMaterial,
          { id: materialId, ...novosDados },
          4
        );
        
        // Atualizar ambientes com novas posições das peças
        const ambientesAtualizados = orc.ambientes.map(amb => ({
          ...amb,
          pecas: amb.pecas.map(p => {
            if (p.materialId === materialId) {
              const pecaAtualizada = pecasDoMaterial.find(pm => pm.id === p.id);
              return pecaAtualizada || p;
            }
            return p;
          })
        }));
        
        // Manter chapas de outros materiais e adicionar novas do material alterado
        const chapasOutrosMateriais = orc.chapas.filter(ch => ch.materialId !== materialId);
        const todasChapas = [...chapasOutrosMateriais, ...novasChapas];
        
        return {
          ...orc,
          ambientes: ambientesAtualizados,
          chapas: todasChapas
        };
      }
      
      return orc;
    });
    
    setOrcamentos(orcamentosAtualizados);
    
    // Se há orçamento atual aberto e usa este material, reorganizar
    if (orcamentoAtual) {
      const usaMaterial = orcamentoAtual.chapas.some(ch => ch.materialId === materialId);
      
      if (usaMaterial) {
        const pecasDoMaterial = [];
        orcamentoAtual.ambientes.forEach(amb => {
          amb.pecas.forEach(peca => {
            if (peca.materialId === materialId) {
              pecasDoMaterial.push({ ...peca, chapaId: null });
            }
          });
        });
        
        const novasChapas = reorganizarPecasComNovoTamanho(
          pecasDoMaterial,
          { id: materialId, ...novosDados },
          4
        );
        
        const ambientesAtualizados = orcamentoAtual.ambientes.map(amb => ({
          ...amb,
          pecas: amb.pecas.map(p => {
            if (p.materialId === materialId) {
              const pecaAtualizada = pecasDoMaterial.find(pm => pm.id === p.id);
              return pecaAtualizada || p;
            }
            return p;
          })
        }));
        
        const chapasOutrosMateriais = orcamentoAtual.chapas.filter(ch => ch.materialId !== materialId);
        const todasChapas = [...chapasOutrosMateriais, ...novasChapas];
        
        setOrcamentoAtual({
          ...orcamentoAtual,
          ambientes: ambientesAtualizados,
          chapas: todasChapas
        });
      }
    }
  };

  // Função auxiliar para reorganizar peças com novo tamanho de chapa
  const reorganizarPecasComNovoTamanho = (pecas, material, espacamento) => {
    const chapas = [];
    const pecasOrdenadas = [...pecas].sort((a, b) => {
      // Ordenar por área (maior primeiro) para melhor aproveitamento
      const areaA = a.comprimento * a.altura;
      const areaB = b.comprimento * b.altura;
      return areaB - areaA;
    });

    pecasOrdenadas.forEach(peca => {
      let colocada = false;

      // Tentar colocar nas chapas existentes
      for (let chapa of chapas) {
        const pos = encontrarPosicaoNaChapaAux(chapa, peca, material, espacamento);
        if (pos) {
          peca.chapaId = chapa.id;
          peca.posX = pos.x;
          peca.posY = pos.y;
          chapa.pecas.push(peca);
          colocada = true;
          break;
        }
      }

      // Se não coube, criar nova chapa
      if (!colocada) {
        const novaChapa = {
          id: Date.now() + Math.random(),
          materialId: material.id,
          material: material,
          pecas: []
        };
        
        peca.chapaId = novaChapa.id;
        peca.posX = espacamento;
        peca.posY = espacamento;
        novaChapa.pecas.push(peca);
        chapas.push(novaChapa);
      }
    });

    return chapas;
  };

  // Função auxiliar para encontrar posição (considerando rotação)
  const encontrarPosicaoNaChapaAux = (chapa, peca, material, espacamento) => {
    const larguraChapa = material.comprimento;
    const alturaChapa = material.altura;
    
    const larguraPeca = peca.rotacao === 90 ? peca.altura : peca.comprimento;
    const alturaPeca = peca.rotacao === 90 ? peca.comprimento : peca.altura;
    
    for (let y = espacamento; y + alturaPeca + espacamento <= alturaChapa; y += 5) {
      for (let x = espacamento; x + larguraPeca + espacamento <= larguraChapa; x += 5) {
        const sobrepoe = chapa.pecas.some(p => {
          const larguraOutra = p.rotacao === 90 ? p.altura : p.comprimento;
          const alturaOutra = p.rotacao === 90 ? p.comprimento : p.altura;
          
          const distanciaX = Math.abs((x + larguraPeca / 2) - (p.posX + larguraOutra / 2));
          const distanciaY = Math.abs((y + alturaPeca / 2) - (p.posY + alturaOutra / 2));
          const somaLarguras = (larguraPeca + larguraOutra) / 2 + espacamento;
          const somaAlturas = (alturaPeca + alturaOutra) / 2 + espacamento;
          
          return distanciaX < somaLarguras && distanciaY < somaAlturas;
        });
        
        if (!sobrepoe) {
          return { x, y };
        }
      }
    }
    return null;
  };

  // Girar peça
  const girarPeca = (pecaId, chapaId) => {
    const ambientesAtualizados = orcamentoAtual.ambientes.map(amb => ({
      ...amb,
      pecas: amb.pecas.map(p => {
        if (p.id === pecaId) {
          const novaRotacao = p.rotacao === 0 ? 90 : 0;
          return { ...p, rotacao: novaRotacao };
        }
        return p;
      })
    }));

    // Reconstruir as chapas
    const todasPecas = ambientesAtualizados.flatMap(amb => amb.pecas);
    const chapasAtualizadas = orcamentoAtual.chapas.map(chapa => ({
      ...chapa,
      pecas: todasPecas.filter(p => p.chapaId === chapa.id)
    }));

    setOrcamentoAtual({ 
      ...orcamentoAtual, 
      ambientes: ambientesAtualizados, 
      chapas: chapasAtualizadas 
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header Moderno */}
        <header className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl shadow-xl p-8 mb-8 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                  <Grid size={28} className="text-white" />
                </div>
                Sistema de Orçamento
              </h1>
              <p className="text-slate-300 text-lg">Mármore & Granito - Gestão Profissional</p>
            </div>
            {tela !== 'lista' && (
              <button
                onClick={() => setTela('lista')}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-xl transition-all duration-200 border border-white/20"
              >
                <Home size={20} />
                Início
              </button>
            )}
          </div>
        </header>

        {/* Modal Novo Orçamento - Design Moderno */}
        {mostrarModalNovoOrcamento && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4 border border-slate-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                  <PlusCircle size={24} className="text-white" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Novo Orçamento</h2>
              </div>
              <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Nome do Orçamento
                </label>
                <input
                  type="text"
                  value={nomeNovoOrcamento}
                  onChange={(e) => setNomeNovoOrcamento(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      confirmarCriacaoOrcamento();
                    }
                  }}
                  className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 focus:border-blue-500 focus:outline-none transition-colors"
                  placeholder="Ex: Cliente João Silva - Cozinha"
                  autoFocus
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setMostrarModalNovoOrcamento(false);
                    setNomeNovoOrcamento('');
                  }}
                  className="px-6 py-3 border-2 border-slate-200 rounded-xl hover:bg-slate-50 transition-all duration-200 font-medium text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmarCriacaoOrcamento}
                  className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-semibold"
                >
                  Criar Orçamento
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Menu Principal - Design Moderno */}
        {tela === 'lista' && (
          <div className="space-y-8">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Card Materiais - Redesenhado */}
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-slate-200 hover:shadow-xl transition-shadow duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                      <Package size={20} className="text-white" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800">Materiais</h2>
                  </div>
                  <button
                    onClick={() => setTela('novo-material')}
                    className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2.5 rounded-xl hover:shadow-lg transition-all duration-200 font-medium"
                  >
                    <PlusCircle size={18} />
                    Novo
                  </button>
                </div>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {materiais.map(mat => (
                    <div key={mat.id} className="bg-gradient-to-r from-slate-50 to-slate-100 border border-slate-200 rounded-xl p-4 hover:shadow-md transition-all duration-200">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-800 text-lg">{mat.nome}</h3>
                          <div className="grid grid-cols-2 gap-3 mt-2">
                            <div>
                              <p className="text-xs text-slate-500">Dimensões</p>
                              <p className="text-sm font-semibold text-slate-700">{mat.comprimento} x {mat.altura} mm</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">Custo</p>
                              <p className="text-sm font-semibold text-green-600">R$ {mat.custo.toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => {
                              setMaterialEditando(mat);
                              setNovoMaterial({
                                nome: mat.nome,
                                comprimento: mat.comprimento.toString(),
                                altura: mat.altura.toString(),
                                custo: mat.custo.toString()
                              });
                              setTela('editar-material');
                            }}
                            className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg transition-colors"
                            title="Editar material"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Deseja realmente excluir este material?')) {
                                setMateriais(materiais.filter(m => m.id !== mat.id));
                              }
                            }}
                            className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                            title="Excluir material"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card Orçamentos - Redesenhado */}
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-slate-200 hover:shadow-xl transition-shadow duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                      <FileText size={20} className="text-white" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800">Orçamentos</h2>
                  </div>
                  <button
                    onClick={criarOrcamento}
                    className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-2.5 rounded-xl hover:shadow-lg transition-all duration-200 font-medium"
                  >
                    <PlusCircle size={18} />
                    Novo
                  </button>
                </div>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {orcamentos.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <FileText size={32} className="text-slate-400" />
                      </div>
                      <p className="text-slate-500">Nenhum orçamento criado ainda</p>
                    </div>
                  ) : (
                    orcamentos.map(orc => {
                      const totalPecas = orc.ambientes.reduce((sum, amb) => sum + amb.pecas.length, 0);
                      const orcCalc = calcularOrcamentoSalvo(orc);
                      return (
                        <div 
                          key={orc.id} 
                          className="bg-gradient-to-r from-slate-50 to-slate-100 border border-slate-200 rounded-xl p-4 hover:shadow-md transition-all duration-200 cursor-pointer"
                          onClick={() => {
                            setOrcamentoAtual(orc);
                            setTela('orcamento');
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="font-bold text-slate-800 text-lg">{orc.nome || `Orçamento #${String(orc.id).slice(-6)}`}</p>
                              <p className="text-xs text-slate-500 mt-1">📅 {orc.data}</p>
                              <div className="flex gap-4 mt-2 text-xs text-slate-600">
                                <span>🏠 {orc.ambientes.length} ambientes</span>
                                <span>📦 {totalPecas} peças</span>
                                <span>📄 {orc.chapas.length} chapas</span>
                              </div>
                            </div>
                            <div className="text-right ml-4">
                              <p className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                                R$ {orcCalc.total.toFixed(2)}
                              </p>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm('Deseja realmente excluir este orçamento?')) {
                                    setOrcamentos(orcamentos.filter(o => o.id !== orc.id));
                                  }
                                }}
                                className="mt-2 text-red-600 hover:bg-red-50 px-3 py-1 rounded-lg text-xs flex items-center gap-1 transition-colors"
                              >
                                <Trash2 size={14} />
                                Excluir
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Cadastro de Material */}
        {tela === 'novo-material' && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-gray-800">Novo Material</h2>
              <button
                onClick={() => setTela('lista')}
                className="text-gray-600 hover:text-gray-800"
              >
                <X size={24} />
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome do Material</label>
                <input
                  type="text"
                  value={novoMaterial.nome}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, nome: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="Ex: Mármore Branco Carrara"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Comprimento da Chapa (mm)</label>
                <input
                  type="number"
                  value={novoMaterial.comprimento}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, comprimento: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="3000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Altura da Chapa (mm)</label>
                <input
                  type="number"
                  value={novoMaterial.altura}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, altura: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="2000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Custo por Chapa (R$)</label>
                <input
                  type="number"
                  value={novoMaterial.custo}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, custo: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="1500.00"
                  step="0.01"
                />
              </div>
            </div>
            <div className="mt-6">
              <button
                onClick={() => {
                  if (novoMaterial.nome && novoMaterial.comprimento && novoMaterial.altura && novoMaterial.custo) {
                    setMateriais([...materiais, {
                      id: Date.now(),
                      nome: novoMaterial.nome,
                      comprimento: parseFloat(novoMaterial.comprimento),
                      altura: parseFloat(novoMaterial.altura),
                      custo: parseFloat(novoMaterial.custo)
                    }]);
                    setNovoMaterial({ nome: '', comprimento: '', altura: '', custo: '' });
                    setTela('lista');
                  }
                }}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
              >
                Salvar Material
              </button>
            </div>
          </div>
        )}

        {/* Edição de Material */}
        {tela === 'editar-material' && materialEditando && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-gray-800">Editar Material</h2>
              <button
                onClick={() => {
                  setTela('lista');
                  setMaterialEditando(null);
                  setNovoMaterial({ nome: '', comprimento: '', altura: '', custo: '' });
                }}
                className="text-gray-600 hover:text-gray-800"
              >
                <X size={24} />
              </button>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-yellow-800 font-semibold mb-1">
                ⚠️ Atenção: Alterações neste material afetarão todos os orçamentos
              </p>
              <p className="text-xs text-yellow-700">
                • Mudanças de preço: atualizam o valor dos orçamentos automaticamente<br/>
                • Mudanças de tamanho: reorganizam as peças e podem adicionar novas chapas se necessário
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome do Material</label>
                <input
                  type="text"
                  value={novoMaterial.nome}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, nome: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="Ex: Mármore Branco Carrara"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Comprimento da Chapa (mm)</label>
                <input
                  type="number"
                  value={novoMaterial.comprimento}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, comprimento: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="3000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Altura da Chapa (mm)</label>
                <input
                  type="number"
                  value={novoMaterial.altura}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, altura: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="2000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Custo por Chapa (R$)</label>
                <input
                  type="number"
                  value={novoMaterial.custo}
                  onChange={(e) => setNovoMaterial({ ...novoMaterial, custo: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="1500.00"
                  step="0.01"
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  if (novoMaterial.nome && novoMaterial.comprimento && novoMaterial.altura && novoMaterial.custo) {
                    atualizarMaterial(materialEditando.id, {
                      nome: novoMaterial.nome,
                      comprimento: parseFloat(novoMaterial.comprimento),
                      altura: parseFloat(novoMaterial.altura),
                      custo: parseFloat(novoMaterial.custo)
                    });
                    setNovoMaterial({ nome: '', comprimento: '', altura: '', custo: '' });
                    setMaterialEditando(null);
                    setTela('lista');
                    alert('Material atualizado com sucesso!\n\nTodos os orçamentos foram recalculados.\nPeças foram reorganizadas nas chapas conforme o novo tamanho.');
                  }
                }}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
              >
                Salvar Alterações
              </button>
              <button
                onClick={() => {
                  setTela('lista');
                  setMaterialEditando(null);
                  setNovoMaterial({ nome: '', comprimento: '', altura: '', custo: '' });
                }}
                className="border border-gray-300 px-6 py-2 rounded-lg hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Tela de Orçamento */}
        {tela === 'orcamento' && orcamentoAtual && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex-1 mr-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={orcamentoAtual.nome}
                      onChange={(e) => setOrcamentoAtual({ ...orcamentoAtual, nome: e.target.value })}
                      className="text-2xl font-semibold text-gray-800 border-b-2 border-transparent hover:border-blue-300 focus:border-blue-500 focus:outline-none flex-1"
                      placeholder="Nome do orçamento"
                    />
                    <Edit2 size={20} className="text-gray-400" title="Clique no nome para editar" />
                  </div>
                  <p className="text-sm text-gray-500 mt-1">Criado em: {orcamentoAtual.data}</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setTela('plano-corte')}
                    className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
                  >
                    <Grid size={20} />
                    Plano de Corte
                  </button>
                  <button
                    onClick={() => {
                      // Verificar se é um orçamento existente ou novo
                      const existe = orcamentos.find(o => o.id === orcamentoAtual.id);
                      
                      if (existe) {
                        // Atualizar orçamento existente
                        setOrcamentos(orcamentos.map(o => 
                          o.id === orcamentoAtual.id ? orcamentoAtual : o
                        ));
                        alert('Orçamento atualizado com sucesso!');
                      } else {
                        // Adicionar novo orçamento
                        setOrcamentos([...orcamentos, orcamentoAtual]);
                        alert('Orçamento salvo com sucesso!');
                      }
                      
                      setTela('lista');
                      setOrcamentoAtual(null);
                    }}
                    className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                  >
                    <Save size={20} />
                    Salvar Orçamento
                  </button>
                  <button
                    onClick={() => {
                      setTela('lista');
                      setOrcamentoAtual(null);
                    }}
                    className="text-gray-600 hover:text-gray-800"
                  >
                    <X size={24} />
                  </button>
                </div>
              </div>

              {/* Adicionar Ambiente */}
              <div className="mb-6">
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Nome do ambiente (ex: Cozinha)"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        adicionarAmbiente(e.target.value);
                        e.target.value = '';
                      }
                    }}
                  />
                  <button
                    onClick={(e) => {
                      const input = e.target.previousSibling;
                      adicionarAmbiente(input.value);
                      input.value = '';
                    }}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                  >
                    Adicionar Ambiente
                  </button>
                </div>
              </div>

              {/* Lista de Ambientes */}
              <div className="space-y-4">
                {orcamentoAtual.ambientes.map(ambiente => (
                  <AmbienteCard
                    key={ambiente.id}
                    ambiente={ambiente}
                    materiais={materiais}
                    onAdicionarPeca={(peca) => adicionarPeca(ambiente.id, peca)}
                  />
                ))}
              </div>
            </div>

            {/* Resumo do Orçamento */}
            <ResumoOrcamento orcamentoAtual={orcamentoAtual} materiais={materiais} />
          </div>
        )}

        {/* Plano de Corte */}
        {tela === 'plano-corte' && orcamentoAtual && (
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                  <Grid size={20} className="text-white" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Plano de Corte</h2>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={imprimirPlanoCorte}
                  className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-2.5 rounded-xl hover:shadow-lg transition-all duration-200 font-medium"
                >
                  <FileText size={20} />
                  Imprimir Plano
                </button>
                <button
                  onClick={() => setTela('orcamento')}
                  className="flex items-center gap-2 text-slate-600 hover:text-slate-800 border-2 border-slate-200 px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-all duration-200"
                >
                  <X size={20} />
                  Voltar
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {orcamentoAtual.chapas.map((chapa, idx) => (
                <PlanoCorteChapa
                  key={chapa.id}
                  chapa={chapa}
                  numero={idx + 1}
                  onMoverPeca={moverPeca}
                  onMoverPecaNaChapa={moverPecaNaChapa}
                  onGirarPeca={girarPeca}
                  pecaArrastando={pecaArrastando}
                  setPecaArrastando={setPecaArrastando}
                  todasChapas={orcamentoAtual.chapas}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Componente de Card de Ambiente
const AmbienteCard = ({ ambiente, materiais, onAdicionarPeca }) => {
  const [expandido, setExpandido] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [novaPeca, setNovaPeca] = useState({
    nome: '',
    altura: '',
    comprimento: '',
    quantidade: 1,
    materialId: materiais[0]?.id || null,
    acabamentos: {
      esquadria: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } },
      boleado: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } },
      polimento: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } },
      canal: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } }
    },
    cuba: 0,
    cubaEsculpida: 0,
    cooktop: 0,
    recorte: 0,
    pes: 0
  });

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div
        className="bg-gray-50 p-4 cursor-pointer hover:bg-gray-100"
        onClick={() => setExpandido(!expandido)}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">{ambiente.nome}</h3>
          <span className="text-sm text-gray-600">{ambiente.pecas.length} peças</span>
        </div>
      </div>

      {expandido && (
        <div className="p-4 space-y-4">
          {/* Lista de Peças */}
          {ambiente.pecas.map(peca => {
            const material = materiais.find(m => m.id === peca.materialId);
            return (
              <div key={peca.id} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                <div className="flex gap-3">
                  {/* Miniatura da peça */}
                  <div className="flex-shrink-0" style={{ width: '120px', height: '90px' }}>
                    <PreviewAcabamentos peca={peca} mostrarSempre={true} mini={true} />
                  </div>
                  
                  {/* Informações da peça */}
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-800 mb-2">{peca.nome || 'Sem nome'}</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-gray-500 text-xs">Dimensões</p>
                        <p className="font-medium text-xs">{peca.comprimento} x {peca.altura} mm</p>
                      </div>
                      <div>
                        <p className="text-gray-500 text-xs">Material</p>
                        <p className="font-medium text-xs">{material?.nome}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 text-xs">Chapa</p>
                        <p className="font-medium text-xs">#{peca.chapaId ? String(peca.chapaId).slice(-4) : 'N/A'}</p>
                      </div>
                    </div>
                    
                    {/* Acabamentos aplicados */}
                    {peca.acabamentos && Object.values(peca.acabamentos).some(a => a.ativo) && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {Object.keys(peca.acabamentos).map(tipo => {
                          const acab = peca.acabamentos[tipo];
                          if (!acab.ativo) return null;
                          const cores = {
                            esquadria: 'bg-red-100 text-red-700',
                            boleado: 'bg-yellow-100 text-yellow-700',
                            polimento: 'bg-blue-100 text-blue-700',
                            canal: 'bg-orange-100 text-orange-700'
                          };
                          return (
                            <span key={tipo} className={`text-xs px-2 py-0.5 rounded ${cores[tipo]}`}>
                              {tipo.charAt(0).toUpperCase() + tipo.slice(1)}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Botão Adicionar Peça */}
          {!mostrarForm && (
            <button
              onClick={() => setMostrarForm(true)}
              className="w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-gray-600 hover:border-blue-500 hover:text-blue-600"
            >
              + Adicionar Peça
            </button>
          )}

          {/* Formulário de Nova Peça */}
          {mostrarForm && (
            <div className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50">
              <h4 className="font-semibold mb-3">Nova Peça</h4>
              <div className="mb-3">
                <label className="block text-xs font-medium mb-1">Nome da Peça *</label>
                <input
                  type="text"
                  value={novaPeca.nome}
                  onChange={(e) => setNovaPeca({ ...novaPeca, nome: e.target.value })}
                  className="w-full border rounded px-2 py-1 text-sm"
                  placeholder="Ex: Bancada Pia, Mesa Jantar, etc"
                />
              </div>
              <div className="grid md:grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Altura (mm)</label>
                  <input
                    type="number"
                    value={novaPeca.altura}
                    onChange={(e) => setNovaPeca({ ...novaPeca, altura: e.target.value })}
                    className="w-full border rounded px-2 py-1 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Comprimento (mm)</label>
                  <input
                    type="number"
                    value={novaPeca.comprimento}
                    onChange={(e) => setNovaPeca({ ...novaPeca, comprimento: e.target.value })}
                    className="w-full border rounded px-2 py-1 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Quantidade</label>
                  <input
                    type="number"
                    value={novaPeca.quantidade}
                    onChange={(e) => setNovaPeca({ ...novaPeca, quantidade: parseInt(e.target.value) || 1 })}
                    className="w-full border rounded px-2 py-1 text-sm"
                    min="1"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium mb-1">Material</label>
                  <select
                    value={novaPeca.materialId}
                    onChange={(e) => setNovaPeca({ ...novaPeca, materialId: parseInt(e.target.value) })}
                    className="w-full border rounded px-2 py-1 text-sm"
                  >
                    {materiais.map(mat => (
                      <option key={mat.id} value={mat.id}>{mat.nome}</option>
                    ))}
                  </select>
                </div>
              </div>

              <h5 className="font-medium text-sm mb-2">Acabamentos (opcional)</h5>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={novaPeca.acabamentos.esquadria.ativo}
                    onChange={(e) => {
                      setNovaPeca({
                        ...novaPeca,
                        acabamentos: {
                          ...novaPeca.acabamentos,
                          esquadria: { ...novaPeca.acabamentos.esquadria, ativo: e.target.checked }
                        }
                      });
                    }}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Esquadria (R$ 35/m)</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={novaPeca.acabamentos.boleado.ativo}
                    onChange={(e) => {
                      setNovaPeca({
                        ...novaPeca,
                        acabamentos: {
                          ...novaPeca.acabamentos,
                          boleado: { ...novaPeca.acabamentos.boleado, ativo: e.target.checked }
                        }
                      });
                    }}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Boleado (R$ 15/m)</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={novaPeca.acabamentos.polimento.ativo}
                    onChange={(e) => {
                      setNovaPeca({
                        ...novaPeca,
                        acabamentos: {
                          ...novaPeca.acabamentos,
                          polimento: { ...novaPeca.acabamentos.polimento, ativo: e.target.checked }
                        }
                      });
                    }}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Polimento (R$ 22/m)</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={novaPeca.acabamentos.canal.ativo}
                    onChange={(e) => {
                      setNovaPeca({
                        ...novaPeca,
                        acabamentos: {
                          ...novaPeca.acabamentos,
                          canal: { ...novaPeca.acabamentos.canal, ativo: e.target.checked }
                        }
                      });
                    }}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Canal (R$ 15/m)</span>
                </label>
              </div>
              
              {/* Preview Sempre Visível */}
              {novaPeca.comprimento && novaPeca.altura && (
                <div className="mb-3">
                  <PreviewAcabamentos peca={novaPeca} />
                </div>
              )}
              
              {/* Preview Unificado de Acabamentos */}
              {(novaPeca.acabamentos.esquadria.ativo || 
                novaPeca.acabamentos.boleado.ativo || 
                novaPeca.acabamentos.polimento.ativo || 
                novaPeca.acabamentos.canal.ativo) && (
                <div className="mb-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <h6 className="font-semibold text-sm mb-2">📐 Selecione os lados para cada acabamento:</h6>
                  
                  {/* Controles por tipo de acabamento */}
                  <div className="space-y-2">
                    {novaPeca.acabamentos.esquadria.ativo && (
                      <div className="bg-white rounded p-2 border border-red-200">
                        <p className="text-xs font-semibold text-red-600 mb-1">🔴 Esquadria - Selecione os lados:</p>
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  esquadria: {
                                    ...novaPeca.acabamentos.esquadria,
                                    lados: {
                                      ...novaPeca.acabamentos.esquadria.lados,
                                      superior: !novaPeca.acabamentos.esquadria.lados.superior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.esquadria.lados.superior 
                                ? 'bg-red-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Superior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  esquadria: {
                                    ...novaPeca.acabamentos.esquadria,
                                    lados: {
                                      ...novaPeca.acabamentos.esquadria.lados,
                                      inferior: !novaPeca.acabamentos.esquadria.lados.inferior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.esquadria.lados.inferior 
                                ? 'bg-red-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Inferior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  esquadria: {
                                    ...novaPeca.acabamentos.esquadria,
                                    lados: {
                                      ...novaPeca.acabamentos.esquadria.lados,
                                      esquerda: !novaPeca.acabamentos.esquadria.lados.esquerda
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.esquadria.lados.esquerda 
                                ? 'bg-red-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Esquerda
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  esquadria: {
                                    ...novaPeca.acabamentos.esquadria,
                                    lados: {
                                      ...novaPeca.acabamentos.esquadria.lados,
                                      direita: !novaPeca.acabamentos.esquadria.lados.direita
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.esquadria.lados.direita 
                                ? 'bg-red-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Direita
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {novaPeca.acabamentos.boleado.ativo && (
                      <div className="bg-white rounded p-2 border border-yellow-200">
                        <p className="text-xs font-semibold text-yellow-600 mb-1">🟡 Boleado - Selecione os lados:</p>
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  boleado: {
                                    ...novaPeca.acabamentos.boleado,
                                    lados: {
                                      ...novaPeca.acabamentos.boleado.lados,
                                      superior: !novaPeca.acabamentos.boleado.lados.superior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.boleado.lados.superior 
                                ? 'bg-yellow-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Superior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  boleado: {
                                    ...novaPeca.acabamentos.boleado,
                                    lados: {
                                      ...novaPeca.acabamentos.boleado.lados,
                                      inferior: !novaPeca.acabamentos.boleado.lados.inferior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.boleado.lados.inferior 
                                ? 'bg-yellow-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Inferior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  boleado: {
                                    ...novaPeca.acabamentos.boleado,
                                    lados: {
                                      ...novaPeca.acabamentos.boleado.lados,
                                      esquerda: !novaPeca.acabamentos.boleado.lados.esquerda
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.boleado.lados.esquerda 
                                ? 'bg-yellow-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Esquerda
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  boleado: {
                                    ...novaPeca.acabamentos.boleado,
                                    lados: {
                                      ...novaPeca.acabamentos.boleado.lados,
                                      direita: !novaPeca.acabamentos.boleado.lados.direita
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.boleado.lados.direita 
                                ? 'bg-yellow-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Direita
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {novaPeca.acabamentos.polimento.ativo && (
                      <div className="bg-white rounded p-2 border border-blue-200">
                        <p className="text-xs font-semibold text-blue-600 mb-1">🔵 Polimento - Selecione os lados:</p>
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  polimento: {
                                    ...novaPeca.acabamentos.polimento,
                                    lados: {
                                      ...novaPeca.acabamentos.polimento.lados,
                                      superior: !novaPeca.acabamentos.polimento.lados.superior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.polimento.lados.superior 
                                ? 'bg-blue-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Superior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  polimento: {
                                    ...novaPeca.acabamentos.polimento,
                                    lados: {
                                      ...novaPeca.acabamentos.polimento.lados,
                                      inferior: !novaPeca.acabamentos.polimento.lados.inferior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.polimento.lados.inferior 
                                ? 'bg-blue-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Inferior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  polimento: {
                                    ...novaPeca.acabamentos.polimento,
                                    lados: {
                                      ...novaPeca.acabamentos.polimento.lados,
                                      esquerda: !novaPeca.acabamentos.polimento.lados.esquerda
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.polimento.lados.esquerda 
                                ? 'bg-blue-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Esquerda
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  polimento: {
                                    ...novaPeca.acabamentos.polimento,
                                    lados: {
                                      ...novaPeca.acabamentos.polimento.lados,
                                      direita: !novaPeca.acabamentos.polimento.lados.direita
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.polimento.lados.direita 
                                ? 'bg-blue-600 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Direita
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {novaPeca.acabamentos.canal.ativo && (
                      <div className="bg-white rounded p-2 border border-orange-200">
                        <p className="text-xs font-semibold text-orange-600 mb-1">🟠 Canal - Selecione os lados:</p>
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  canal: {
                                    ...novaPeca.acabamentos.canal,
                                    lados: {
                                      ...novaPeca.acabamentos.canal.lados,
                                      superior: !novaPeca.acabamentos.canal.lados.superior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.canal.lados.superior 
                                ? 'bg-orange-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Superior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  canal: {
                                    ...novaPeca.acabamentos.canal,
                                    lados: {
                                      ...novaPeca.acabamentos.canal.lados,
                                      inferior: !novaPeca.acabamentos.canal.lados.inferior
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.canal.lados.inferior 
                                ? 'bg-orange-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Inferior
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  canal: {
                                    ...novaPeca.acabamentos.canal,
                                    lados: {
                                      ...novaPeca.acabamentos.canal.lados,
                                      esquerda: !novaPeca.acabamentos.canal.lados.esquerda
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.canal.lados.esquerda 
                                ? 'bg-orange-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Esquerda
                          </button>
                          <button
                            onClick={() => {
                              setNovaPeca({
                                ...novaPeca,
                                acabamentos: {
                                  ...novaPeca.acabamentos,
                                  canal: {
                                    ...novaPeca.acabamentos.canal,
                                    lados: {
                                      ...novaPeca.acabamentos.canal.lados,
                                      direita: !novaPeca.acabamentos.canal.lados.direita
                                    }
                                  }
                                }
                              });
                            }}
                            className={`text-xs py-1 px-2 rounded ${
                              novaPeca.acabamentos.canal.lados.direita 
                                ? 'bg-orange-500 text-white' 
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            Direita
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <h5 className="font-medium text-sm mb-2">Recortes (opcional)</h5>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
                <div>
                  <label className="block text-xs mb-1">Cuba</label>
                  <input
                    type="number"
                    value={novaPeca.cuba}
                    onChange={(e) => setNovaPeca({ ...novaPeca, cuba: parseInt(e.target.value) || 0 })}
                    className="w-full border rounded px-2 py-1 text-sm"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Cuba Esculpida</label>
                  <input
                    type="number"
                    value={novaPeca.cubaEsculpida}
                    onChange={(e) => setNovaPeca({ ...novaPeca, cubaEsculpida: parseInt(e.target.value) || 0 })}
                    className="w-full border rounded px-2 py-1 text-sm"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Cooktop</label>
                  <input
                    type="number"
                    value={novaPeca.cooktop}
                    onChange={(e) => setNovaPeca({ ...novaPeca, cooktop: parseInt(e.target.value) || 0 })}
                    className="w-full border rounded px-2 py-1 text-sm"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Recorte</label>
                  <input
                    type="number"
                    value={novaPeca.recorte}
                    onChange={(e) => setNovaPeca({ ...novaPeca, recorte: parseInt(e.target.value) || 0 })}
                    className="w-full border rounded px-2 py-1 text-sm"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Pés</label>
                  <input
                    type="number"
                    value={novaPeca.pes}
                    onChange={(e) => setNovaPeca({ ...novaPeca, pes: parseInt(e.target.value) || 0 })}
                    className="w-full border rounded px-2 py-1 text-sm"
                    min="0"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (novaPeca.nome && novaPeca.altura && novaPeca.comprimento && novaPeca.materialId) {
                      onAdicionarPeca({
                        ...novaPeca,
                        altura: parseFloat(novaPeca.altura),
                        comprimento: parseFloat(novaPeca.comprimento)
                      });
                      setNovaPeca({
                        nome: '',
                        altura: '',
                        comprimento: '',
                        quantidade: 1,
                        materialId: materiais[0]?.id || null,
                        acabamentos: {
                          esquadria: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } },
                          boleado: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } },
                          polimento: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } },
                          canal: { ativo: false, lados: { superior: false, inferior: false, esquerda: false, direita: false } }
                        },
                        cuba: 0,
                        cubaEsculpida: 0,
                        cooktop: 0,
                        recorte: 0,
                        pes: 0
                      });
                      setMostrandoPreviewAcabamento(null);
                      setMostrarForm(false);
                    } else {
                      alert('Por favor, preencha o nome, altura e comprimento da peça!');
                    }
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
                >
                  Adicionar
                </button>
                <button
                  onClick={() => setMostrarForm(false)}
                  className="border border-gray-300 px-4 py-2 rounded text-sm hover:bg-gray-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Componente de Pré-visualização de Acabamentos
const PreviewAcabamentos = ({ peca, mostrarSempre = false, mini = false }) => {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    desenharPreview();
  }, [peca]);
  
  const desenharPreview = () => {
    const canvas = canvasRef.current;
    if (!canvas || !peca.comprimento || !peca.altura) return;
    
    const ctx = canvas.getContext('2d');
    const largura = parseFloat(peca.comprimento) || 600;
    const altura = parseFloat(peca.altura) || 400;
    
    // Ajustar tamanho do canvas baseado em mini ou normal
    const canvasWidth = mini ? 120 : 300;
    const canvasHeight = mini ? 90 : 220;
    
    // Escala para caber no canvas
    const escalaX = (canvasWidth - (mini ? 20 : 40)) / largura;
    const escalaY = (canvasHeight - (mini ? 20 : 40)) / altura;
    const escala = Math.min(escalaX, escalaY, mini ? 0.5 : 0.8);
    
    const w = largura * escala;
    const h = altura * escala;
    const offsetX = (canvasWidth - w) / 2;
    const offsetY = (canvasHeight - h) / 2;
    
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    
    // Fundo com gradiente
    const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    gradient.addColorStop(0, '#f8fafc');
    gradient.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    
    if (!mini) {
      // Sombra da peça (apenas em modo normal)
      ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
      ctx.shadowBlur = 15;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
    }
    
    // Peça com gradiente
    const pecaGradient = ctx.createLinearGradient(offsetX, offsetY, offsetX + w, offsetY + h);
    pecaGradient.addColorStop(0, '#ffffff');
    pecaGradient.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = pecaGradient;
    ctx.fillRect(offsetX, offsetY, w, h);
    
    // Resetar sombra
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Borda da peça
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = mini ? 1 : 2;
    ctx.strokeRect(offsetX, offsetY, w, h);
    
    // Desenhar acabamentos
    const coresAcabamentos = {
      esquadria: '#ef4444',
      boleado: '#eab308',
      polimento: '#3b82f6',
      canal: '#f59e0b'
    };
    
    const offsetCanal = mini ? 3 : 10; // Canal fica mais interno
    
    if (peca.acabamentos) {
      Object.keys(peca.acabamentos).forEach(tipoAcab => {
        const acab = peca.acabamentos[tipoAcab];
        if (!acab.ativo) return;
        
        const cor = coresAcabamentos[tipoAcab];
        const isCanal = tipoAcab === 'canal';
        const offset = isCanal ? offsetCanal : 0;
        
        ctx.strokeStyle = cor;
        ctx.lineWidth = mini ? 2 : 4;
        ctx.setLineDash(mini ? [5, 2] : [10, 5]);
        
        // Superior
        if (acab.lados.superior) {
          ctx.beginPath();
          ctx.moveTo(offsetX + offset, offsetY + offset);
          ctx.lineTo(offsetX + w - offset, offsetY + offset);
          ctx.stroke();
        }
        
        // Inferior
        if (acab.lados.inferior) {
          ctx.beginPath();
          ctx.moveTo(offsetX + offset, offsetY + h - offset);
          ctx.lineTo(offsetX + w - offset, offsetY + h - offset);
          ctx.stroke();
        }
        
        // Esquerda
        if (acab.lados.esquerda) {
          ctx.beginPath();
          ctx.moveTo(offsetX + offset, offsetY + offset);
          ctx.lineTo(offsetX + offset, offsetY + h - offset);
          ctx.stroke();
        }
        
        // Direita
        if (acab.lados.direita) {
          ctx.beginPath();
          ctx.moveTo(offsetX + w - offset, offsetY + offset);
          ctx.lineTo(offsetX + w - offset, offsetY + h - offset);
          ctx.stroke();
        }
        
        ctx.setLineDash([]);
      });
    }
    
    if (!mini) {
      // Dimensões com estilo melhorado (apenas em modo normal)
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      
      // Dimensão horizontal
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(offsetX + w/2 - 35, offsetY - 25, 70, 18);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.strokeRect(offsetX + w/2 - 35, offsetY - 25, 70, 18);
      ctx.fillStyle = '#1e293b';
      ctx.fillText(`${largura} mm`, offsetX + w/2, offsetY - 13);
      
      // Dimensão vertical
      ctx.save();
      ctx.translate(offsetX - 25, offsetY + h/2);
      ctx.rotate(-Math.PI/2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-35, -9, 70, 18);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.strokeRect(-35, -9, 70, 18);
      ctx.fillStyle = '#1e293b';
      ctx.fillText(`${altura} mm`, 0, 3);
      ctx.restore();
      
      // Legenda melhorada (apenas em modo normal)
      if (peca.acabamentos && Object.values(peca.acabamentos).some(a => a.ativo)) {
        let legendaX = 10;
        let legendaY = 10;
        
        // Fundo da legenda
        const numAcabamentos = Object.values(peca.acabamentos).filter(a => a.ativo).length;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillRect(8, 8, 110, numAcabamentos * 20 + 12);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(8, 8, 110, numAcabamentos * 20 + 12);
        
        ctx.font = 'bold 9px Arial';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748b';
        ctx.fillText('Acabamentos:', legendaX, legendaY + 8);
        legendaY += 16;
        
        Object.keys(peca.acabamentos).forEach(tipoAcab => {
          const acab = peca.acabamentos[tipoAcab];
          if (acab.ativo) {
            // Linha colorida
            ctx.strokeStyle = coresAcabamentos[tipoAcab];
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 2]);
            ctx.beginPath();
            ctx.moveTo(legendaX, legendaY + 4);
            ctx.lineTo(legendaX + 20, legendaY + 4);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // Nome
            ctx.fillStyle = '#334155';
            ctx.font = '10px Arial';
            ctx.fillText(tipoAcab.charAt(0).toUpperCase() + tipoAcab.slice(1), legendaX + 25, legendaY + 7);
            legendaY += 18;
          }
        });
      }
      
      // Nome da peça no topo (apenas em modo normal)
      if (peca.nome) {
        ctx.font = 'bold 13px Arial';
        ctx.textAlign = 'center';
        const nomeExibir = peca.nome.length > 25 ? peca.nome.substring(0, 25) + '...' : peca.nome;
        
        // Fundo do nome
        const textWidth = ctx.measureText(nomeExibir).width;
        ctx.fillStyle = 'rgba(59, 130, 246, 0.95)';
        ctx.fillRect(150 - textWidth/2 - 8, 4, textWidth + 16, 20);
        
        ctx.fillStyle = '#ffffff';
        ctx.fillText(nomeExibir, 150, 17);
      }
    }
  };
  
  return (
    <div className={`${mini ? 'border border-gray-300 rounded' : 'border-2 border-gray-300 rounded-lg shadow-md'} bg-gradient-to-br from-slate-50 to-slate-100 overflow-hidden`}>
      <canvas 
        ref={canvasRef} 
        className="w-full"
      />
      {!mostrarSempre && !mini && (
        <div className="p-3 border-t-2 border-gray-200 bg-white">
          <p className="text-xs text-gray-600 text-center font-medium">
            👁️ Pré-visualização da peça
          </p>
          <p className="text-xs text-gray-500 text-center mt-1">
            Use os botões abaixo para selecionar os lados de cada acabamento
          </p>
        </div>
      )}
    </div>
  );
};
const ResumoOrcamento = ({ orcamentoAtual, materiais }) => {
  const orcamento = calcularOrcamentoComDetalhes(orcamentoAtual, materiais);
  
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-xl font-semibold mb-4">Resumo do Orçamento</h3>
      
      {/* Chapas de Material */}
      <div className="mb-6">
        <div className="flex justify-between py-2 border-b-2 border-gray-300 mb-3">
          <span className="font-bold text-lg">Chapas de Material</span>
          <span className="font-bold text-lg">R$ {orcamento.subtotal.toFixed(2)}</span>
        </div>
        {Object.keys(orcamento.chapasPorMaterial || {}).map(materialId => {
          const material = materiais.find(m => m.id === parseInt(materialId));
          const qtd = orcamento.chapasPorMaterial[materialId];
          return (
            <div key={materialId} className="flex justify-between text-sm text-gray-700 pl-4 py-1">
              <span>{material?.nome} - {qtd}x chapa(s) de {material?.comprimento}x{material?.altura}mm</span>
              <span>R$ {(material?.custo * qtd).toFixed(2)}</span>
            </div>
          );
        })}
      </div>
      
      {/* Acabamentos Detalhados */}
      {orcamento.detalhesAcabamentos.length > 0 && (
        <div className="mb-6">
          <div className="flex justify-between py-2 border-b-2 border-gray-300 mb-3">
            <span className="font-bold text-lg">Acabamentos</span>
            <span className="font-bold text-lg">R$ {orcamento.acabamentos.toFixed(2)}</span>
          </div>
          {orcamento.detalhesAcabamentos.map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm text-gray-700 pl-4 py-1 border-b border-gray-100">
              <div>
                <span className="font-medium">{item.tipo}</span>
                <span className="text-gray-500 ml-2">({item.medida})</span>
                <div className="text-xs text-gray-500">{item.peca}</div>
              </div>
              <span>R$ {item.valor.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
      
      {/* Recortes Detalhados */}
      {orcamento.detalhesRecortes.length > 0 && (
        <div className="mb-6">
          <div className="flex justify-between py-2 border-b-2 border-gray-300 mb-3">
            <span className="font-bold text-lg">Recortes</span>
            <span className="font-bold text-lg">R$ {orcamento.recortes.toFixed(2)}</span>
          </div>
          {orcamento.detalhesRecortes.map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm text-gray-700 pl-4 py-1 border-b border-gray-100">
              <div>
                <span className="font-medium">{item.tipo}</span>
                <span className="text-gray-500 ml-2">({item.quantidade}x - R$ {item.valorUnit.toFixed(2)} cada)</span>
                <div className="text-xs text-gray-500">{item.peca}</div>
              </div>
              <span>R$ {item.valor.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
      
      {/* Total */}
      <div className="flex justify-between py-4 text-xl font-bold border-t-2 border-gray-400 bg-green-50 px-4 rounded">
        <span>VALOR TOTAL</span>
        <span className="text-green-600">R$ {orcamento.total.toFixed(2)}</span>
      </div>
    </div>
  );
};

// Função auxiliar para calcular orçamento com detalhes
const calcularOrcamentoComDetalhes = (orcamentoAtual, materiais) => {
  if (!orcamentoAtual) return { 
    subtotal: 0, 
    acabamentos: 0, 
    recortes: 0, 
    total: 0, 
    chapasPorMaterial: {},
    detalhesAcabamentos: [],
    detalhesRecortes: []
  };

  let totalChapas = 0;
  const chapasPorMaterial = {};

  // Contar chapas por material
  orcamentoAtual.chapas.forEach(chapa => {
    const key = chapa.materialId;
    chapasPorMaterial[key] = (chapasPorMaterial[key] || 0) + 1;
  });

  // Calcular custo das chapas
  Object.keys(chapasPorMaterial).forEach(materialId => {
    const material = materiais.find(m => m.id === parseInt(materialId));
    if (material) {
      totalChapas += material.custo * chapasPorMaterial[materialId];
    }
  });

  let totalAcabamentos = 0;
  let totalRecortes = 0;
  const detalhesAcabamentos = [];
  const detalhesRecortes = [];

  orcamentoAtual.ambientes.forEach((ambiente, ambIdx) => {
    ambiente.pecas.forEach((peca, pecaIdx) => {
      const nomePeca = peca.nome || `${ambiente.nome} - Peça #${pecaIdx + 1}`;
      
      // Calcular acabamentos por lado
      if (peca.acabamentos) {
        const largura = peca.rotacao === 90 ? peca.altura : peca.comprimento;
        const altura = peca.rotacao === 90 ? peca.comprimento : peca.altura;
        
        // Esquadria - R$ 35/m
        if (peca.acabamentos.esquadria && peca.acabamentos.esquadria.ativo) {
          let totalMm = 0;
          const lados = peca.acabamentos.esquadria.lados;
          if (lados.superior) totalMm += largura;
          if (lados.inferior) totalMm += largura;
          if (lados.esquerda) totalMm += altura;
          if (lados.direita) totalMm += altura;
          
          if (totalMm > 0) {
            const valor = (totalMm / 1000) * 35;
            totalAcabamentos += valor;
            detalhesAcabamentos.push({
              tipo: 'Esquadria',
              peca: nomePeca,
              medida: `${totalMm}mm`,
              valor
            });
          }
        }
        
        // Boleado - R$ 15/m
        if (peca.acabamentos.boleado && peca.acabamentos.boleado.ativo) {
          let totalMm = 0;
          const lados = peca.acabamentos.boleado.lados;
          if (lados.superior) totalMm += largura;
          if (lados.inferior) totalMm += largura;
          if (lados.esquerda) totalMm += altura;
          if (lados.direita) totalMm += altura;
          
          if (totalMm > 0) {
            const valor = (totalMm / 1000) * 15;
            totalAcabamentos += valor;
            detalhesAcabamentos.push({
              tipo: 'Boleado',
              peca: nomePeca,
              medida: `${totalMm}mm`,
              valor
            });
          }
        }
        
        // Polimento - R$ 22/m
        if (peca.acabamentos.polimento && peca.acabamentos.polimento.ativo) {
          let totalMm = 0;
          const lados = peca.acabamentos.polimento.lados;
          if (lados.superior) totalMm += largura;
          if (lados.inferior) totalMm += largura;
          if (lados.esquerda) totalMm += altura;
          if (lados.direita) totalMm += altura;
          
          if (totalMm > 0) {
            const valor = (totalMm / 1000) * 22;
            totalAcabamentos += valor;
            detalhesAcabamentos.push({
              tipo: 'Polimento',
              peca: nomePeca,
              medida: `${totalMm}mm`,
              valor
            });
          }
        }
        
        // Canal - R$ 15/m
        if (peca.acabamentos.canal && peca.acabamentos.canal.ativo) {
          let totalMm = 0;
          const lados = peca.acabamentos.canal.lados;
          if (lados.superior) totalMm += largura;
          if (lados.inferior) totalMm += largura;
          if (lados.esquerda) totalMm += altura;
          if (lados.direita) totalMm += altura;
          
          if (totalMm > 0) {
            const valor = (totalMm / 1000) * 15;
            totalAcabamentos += valor;
            detalhesAcabamentos.push({
              tipo: 'Canal',
              peca: nomePeca,
              medida: `${totalMm}mm`,
              valor
            });
          }
        }
      }
      
      // Recortes
      if (peca.cuba && peca.cuba > 0) {
        const valor = peca.cuba * 100;
        totalRecortes += valor;
        detalhesRecortes.push({
          tipo: 'Cuba',
          peca: nomePeca,
          quantidade: peca.cuba,
          valorUnit: 100,
          valor
        });
      }
      
      if (peca.cubaEsculpida && peca.cubaEsculpida > 0) {
        const valor = peca.cubaEsculpida * 630;
        totalRecortes += valor;
        detalhesRecortes.push({
          tipo: 'Cuba Esculpida',
          peca: nomePeca,
          quantidade: peca.cubaEsculpida,
          valorUnit: 630,
          valor
        });
      }
      
      if (peca.cooktop && peca.cooktop > 0) {
        const valor = peca.cooktop * 150;
        totalRecortes += valor;
        detalhesRecortes.push({
          tipo: 'Cooktop',
          peca: nomePeca,
          quantidade: peca.cooktop,
          valorUnit: 150,
          valor
        });
      }
      
      if (peca.recorte && peca.recorte > 0) {
        const valor = peca.recorte * 60;
        totalRecortes += valor;
        detalhesRecortes.push({
          tipo: 'Recorte',
          peca: nomePeca,
          quantidade: peca.recorte,
          valorUnit: 60,
          valor
        });
      }
      
      if (peca.pes && peca.pes > 0) {
        const valor = peca.pes * 200;
        totalRecortes += valor;
        detalhesRecortes.push({
          tipo: 'Pés',
          peca: nomePeca,
          quantidade: peca.pes,
          valorUnit: 200,
          valor
        });
      }
    });
  });

  return {
    subtotal: totalChapas,
    acabamentos: totalAcabamentos,
    recortes: totalRecortes,
    total: totalChapas + totalAcabamentos + totalRecortes,
    chapasPorMaterial,
    detalhesAcabamentos,
    detalhesRecortes
  };
};

// Componente de Plano de Corte da Chapa
const PlanoCorteChapa = ({ chapa, numero, onMoverPeca, onMoverPecaNaChapa, onGirarPeca, pecaArrastando, setPecaArrastando, todasChapas }) => {
  const [escala, setEscala] = useState(0.15);
  const canvasRef = useRef(null);
  const [arrastandoPeca, setArrastandoPeca] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [pecaSelecionada, setPecaSelecionada] = useState(null);
  const [chapaDestinoSelecionada, setChapaDestinoSelecionada] = useState(null);

  useEffect(() => {
    desenharChapa();
  }, [chapa, escala, arrastandoPeca, pecaSelecionada]);

  const desenharChapa = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const largura = chapa.material.comprimento * escala;
    const altura = chapa.material.altura * escala;

    canvas.width = largura + 100;
    canvas.height = altura + 100;

    // Fundo da chapa
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(50, 50, largura, altura);
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;
    ctx.strokeRect(50, 50, largura, altura);

    // Desenhar grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= chapa.material.comprimento; i += 500) {
      const x = 50 + i * escala;
      ctx.beginPath();
      ctx.moveTo(x, 50);
      ctx.lineTo(x, 50 + altura);
      ctx.stroke();
    }
    for (let i = 0; i <= chapa.material.altura; i += 500) {
      const y = 50 + i * escala;
      ctx.beginPath();
      ctx.moveTo(50, y);
      ctx.lineTo(50 + largura, y);
      ctx.stroke();
    }

    // Desenhar peças
    chapa.pecas.forEach((peca, idx) => {
      if (arrastandoPeca?.id === peca.id) return;

      const x = 50 + peca.posX * escala;
      const y = 50 + peca.posY * escala;
      
      // Considerar rotação para dimensões
      const w = (peca.rotacao === 90 ? peca.altura : peca.comprimento) * escala;
      const h = (peca.rotacao === 90 ? peca.comprimento : peca.altura) * escala;

      // Área de espaçamento (4mm ao redor)
      const espacamento = 4 * escala;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.strokeRect(x - espacamento, y - espacamento, w + espacamento * 2, h + espacamento * 2);
      ctx.setLineDash([]);

      // Peça - destacar se selecionada
      const ehSelecionada = pecaSelecionada === peca.id;
      ctx.fillStyle = ehSelecionada ? '#10b981' : '#3b82f6';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = ehSelecionada ? '#059669' : '#1e40af';
      ctx.lineWidth = ehSelecionada ? 3 : 2;
      ctx.strokeRect(x, y, w, h);

      // Desenhar acabamentos na peça
      if (peca.acabamentos) {
        const coresAcabamentos = {
          esquadria: '#ef4444',
          boleado: '#eab308',
          polimento: '#3b82f6',
          canal: '#f59e0b'
        };
        
        const offsetCanal = 3 * escala; // Canal fica mais interno
        
        Object.keys(peca.acabamentos).forEach(tipoAcab => {
          const acab = peca.acabamentos[tipoAcab];
          if (!acab || !acab.ativo || !acab.lados) return;
          
          const cor = coresAcabamentos[tipoAcab];
          const isCanal = tipoAcab === 'canal';
          const offset = isCanal ? offsetCanal : 0;
          
          ctx.strokeStyle = cor;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 2]);
          
          // Superior
          if (acab.lados.superior) {
            ctx.beginPath();
            ctx.moveTo(x + offset, y + offset);
            ctx.lineTo(x + w - offset, y + offset);
            ctx.stroke();
          }
          
          // Inferior
          if (acab.lados.inferior) {
            ctx.beginPath();
            ctx.moveTo(x + offset, y + h - offset);
            ctx.lineTo(x + w - offset, y + h - offset);
            ctx.stroke();
          }
          
          // Esquerda
          if (acab.lados.esquerda) {
            ctx.beginPath();
            ctx.moveTo(x + offset, y + offset);
            ctx.lineTo(x + offset, y + h - offset);
            ctx.stroke();
          }
          
          // Direita
          if (acab.lados.direita) {
            ctx.beginPath();
            ctx.moveTo(x + w - offset, y + offset);
            ctx.lineTo(x + w - offset, y + h - offset);
            ctx.stroke();
          }
          
          ctx.setLineDash([]);
        });
      }

      // Texto com nome e dimensões (considerando rotação)
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      
      // Nome da peça (truncado se muito longo)
      const nomePeca = peca.nome || `Peça #${idx + 1}`;
      const nomeMaxLen = 15;
      const nomeExibir = nomePeca.length > nomeMaxLen ? nomePeca.substring(0, nomeMaxLen) + '...' : nomePeca;
      ctx.fillText(nomeExibir, x + w/2, y + h/2 - 8);
      
      // Dimensões
      ctx.font = '9px Arial';
      const dimensoes = peca.rotacao === 90 
        ? `${peca.altura}x${peca.comprimento}` 
        : `${peca.comprimento}x${peca.altura}`;
      ctx.fillText(dimensoes, x + w/2, y + h/2 + 3);
      
      // Indicador de rotação
      if (peca.rotacao === 90) {
        ctx.font = 'bold 8px Arial';
        ctx.fillText('↻ 90°', x + w/2, y + h/2 + 13);
      }
    });

    // Desenhar peça sendo arrastada
    if (arrastandoPeca) {
      const w = (arrastandoPeca.rotacao === 90 ? arrastandoPeca.altura : arrastandoPeca.comprimento) * escala;
      const h = (arrastandoPeca.rotacao === 90 ? arrastandoPeca.comprimento : arrastandoPeca.altura) * escala;
      
      // Cor muda para vermelho se houver colisão
      const cor = arrastandoPeca.colisao ? 'rgba(239, 68, 68, 0.7)' : 'rgba(59, 130, 246, 0.6)';
      const corBorda = arrastandoPeca.colisao ? '#dc2626' : '#1e40af';
      
      ctx.fillStyle = cor;
      ctx.fillRect(arrastandoPeca.x, arrastandoPeca.y, w, h);
      ctx.strokeStyle = corBorda;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(arrastandoPeca.x, arrastandoPeca.y, w, h);
      ctx.setLineDash([]);
      
      // Texto de aviso
      if (arrastandoPeca.colisao) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('COLISÃO!', arrastandoPeca.x + w/2, arrastandoPeca.y + h/2);
      }
    }

    // Dimensões
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${chapa.material.comprimento} mm`, 50 + largura/2, 35);
    ctx.save();
    ctx.translate(35, 50 + altura/2);
    ctx.rotate(-Math.PI/2);
    ctx.fillText(`${chapa.material.altura} mm`, 0, 0);
    ctx.restore();
  };

  const handleMouseDown = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Verificar se clicou em alguma peça
    const pecaClicada = chapa.pecas.find(peca => {
      const px = 50 + peca.posX * escala;
      const py = 50 + peca.posY * escala;
      const pw = (peca.rotacao === 90 ? peca.altura : peca.comprimento) * escala;
      const ph = (peca.rotacao === 90 ? peca.comprimento : peca.altura) * escala;
      return x >= px && x <= px + pw && y >= py && y <= py + ph;
    });

    if (pecaClicada) {
      setPecaSelecionada(pecaClicada.id);
      const px = 50 + pecaClicada.posX * escala;
      const py = 50 + pecaClicada.posY * escala;
      setOffset({ x: x - px, y: y - py });
      setArrastandoPeca({ ...pecaClicada, x: px, y: py });
    } else {
      setPecaSelecionada(null);
    }
  };

  const handleMouseMove = (e) => {
    if (!arrastandoPeca) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - offset.x;
    const y = e.clientY - rect.top - offset.y;
    
    // Converter para coordenadas da chapa - SEM arredondamento para movimento suave
    let novaX = Math.max(0, (x - 50) / escala);
    let novaY = Math.max(0, (y - 50) / escala);
    const espacamento = 4;
    
    // MAGNETISMO - Detectar proximidade com outras peças e bordas
    const toleranciaMagnetismo = 20; // pixels de tolerância para ativar o magnetismo
    const larguraPeca = arrastandoPeca.rotacao === 90 ? arrastandoPeca.altura : arrastandoPeca.comprimento;
    const alturaPeca = arrastandoPeca.rotacao === 90 ? arrastandoPeca.comprimento : arrastandoPeca.altura;
    
    // MAGNETISMO NAS BORDAS DA CHAPA
    // Borda esquerda
    if (Math.abs(novaX - espacamento) < toleranciaMagnetismo) {
      novaX = espacamento;
    }
    
    // Borda superior
    if (Math.abs(novaY - espacamento) < toleranciaMagnetismo) {
      novaY = espacamento;
    }
    
    // Borda direita
    const distBordaDireita = Math.abs((novaX + larguraPeca + espacamento) - chapa.material.comprimento);
    if (distBordaDireita < toleranciaMagnetismo) {
      novaX = chapa.material.comprimento - larguraPeca - espacamento;
    }
    
    // Borda inferior
    const distBordaInferior = Math.abs((novaY + alturaPeca + espacamento) - chapa.material.altura);
    if (distBordaInferior < toleranciaMagnetismo) {
      novaY = chapa.material.altura - alturaPeca - espacamento;
    }
    
    // MAGNETISMO ENTRE PEÇAS
    chapa.pecas.forEach(p => {
      if (p.id === arrastandoPeca.id) return;
      
      const larguraOutra = p.rotacao === 90 ? p.altura : p.comprimento;
      const alturaOutra = p.rotacao === 90 ? p.comprimento : p.altura;
      
      // Magnetismo horizontal (alinhamento à direita da peça existente)
      const distDireita = Math.abs(novaX - (p.posX + larguraOutra + espacamento));
      if (distDireita < toleranciaMagnetismo && 
          !(novaY + alturaPeca < p.posY || novaY > p.posY + alturaOutra)) {
        novaX = p.posX + larguraOutra + espacamento;
      }
      
      // Magnetismo horizontal (alinhamento à esquerda da peça existente)
      const distEsquerda = Math.abs((novaX + larguraPeca + espacamento) - p.posX);
      if (distEsquerda < toleranciaMagnetismo && 
          !(novaY + alturaPeca < p.posY || novaY > p.posY + alturaOutra)) {
        novaX = p.posX - larguraPeca - espacamento;
      }
      
      // Magnetismo vertical (alinhamento abaixo da peça existente)
      const distBaixo = Math.abs(novaY - (p.posY + alturaOutra + espacamento));
      if (distBaixo < toleranciaMagnetismo && 
          !(novaX + larguraPeca < p.posX || novaX > p.posX + larguraOutra)) {
        novaY = p.posY + alturaOutra + espacamento;
      }
      
      // Magnetismo vertical (alinhamento acima da peça existente)
      const distCima = Math.abs((novaY + alturaPeca + espacamento) - p.posY);
      if (distCima < toleranciaMagnetismo && 
          !(novaX + larguraPeca < p.posX || novaX > p.posX + larguraOutra)) {
        novaY = p.posY - alturaPeca - espacamento;
      }
      
      // Alinhamento de bordas (mesmo Y)
      if (Math.abs(novaY - p.posY) < toleranciaMagnetismo) {
        novaY = p.posY;
      }
      
      // Alinhamento de bordas (mesmo X)
      if (Math.abs(novaX - p.posX) < toleranciaMagnetismo) {
        novaX = p.posX;
      }
      
      // Alinhamento de bordas inferiores
      const distBordaInferiorPecas = Math.abs((novaY + alturaPeca) - (p.posY + alturaOutra));
      if (distBordaInferiorPecas < toleranciaMagnetismo && 
          !(novaX + larguraPeca < p.posX || novaX > p.posX + larguraOutra)) {
        novaY = (p.posY + alturaOutra) - alturaPeca;
      }
      
      // Alinhamento de bordas direitas
      const distBordaDireitaPecas = Math.abs((novaX + larguraPeca) - (p.posX + larguraOutra));
      if (distBordaDireitaPecas < toleranciaMagnetismo && 
          !(novaY + alturaPeca < p.posY || novaY > p.posY + alturaOutra)) {
        novaX = (p.posX + larguraOutra) - larguraPeca;
      }
    });
    
    // Verificar se a nova posição causaria colisão
    const temColisao = chapa.pecas.some(p => {
      if (p.id === arrastandoPeca.id) return false;
      
      const larguraOutra = p.rotacao === 90 ? p.altura : p.comprimento;
      const alturaOutra = p.rotacao === 90 ? p.comprimento : p.altura;
      
      const centroNovaX = novaX + larguraPeca / 2;
      const centroNovaY = novaY + alturaPeca / 2;
      const centroPecaX = p.posX + larguraOutra / 2;
      const centroPecaY = p.posY + alturaOutra / 2;
      
      const distanciaX = Math.abs(centroNovaX - centroPecaX);
      const distanciaY = Math.abs(centroNovaY - centroPecaY);
      
      const distanciaMinX = (larguraPeca + larguraOutra) / 2 + espacamento;
      const distanciaMinY = (alturaPeca + alturaOutra) / 2 + espacamento;
      
      return distanciaX < distanciaMinX && distanciaY < distanciaMinY;
    });
    
    const foraDosLimites = 
      novaX + larguraPeca + espacamento > chapa.material.comprimento ||
      novaY + alturaPeca + espacamento > chapa.material.altura ||
      novaX < espacamento ||
      novaY < espacamento;
    
    setArrastandoPeca({ 
      ...arrastandoPeca, 
      x: 50 + novaX * escala, 
      y: 50 + novaY * escala,
      posXReal: novaX,
      posYReal: novaY,
      colisao: temColisao || foraDosLimites
    });
  };

  const handleMouseUp = (e) => {
    if (!arrastandoPeca) return;

    // Usar as coordenadas já calculadas pelo magnetismo
    const novaX = arrastandoPeca.posXReal !== undefined ? arrastandoPeca.posXReal : Math.max(0, Math.round((arrastandoPeca.x - 50) / escala));
    const novaY = arrastandoPeca.posYReal !== undefined ? arrastandoPeca.posYReal : Math.max(0, Math.round((arrastandoPeca.y - 50) / escala));

    const espacamento = 4;
    const larguraPeca = arrastandoPeca.rotacao === 90 ? arrastandoPeca.altura : arrastandoPeca.comprimento;
    const alturaPeca = arrastandoPeca.rotacao === 90 ? arrastandoPeca.comprimento : arrastandoPeca.altura;

    // Verificar se está dentro dos limites da chapa
    const dentroDosLimites = 
      novaX + larguraPeca + espacamento <= chapa.material.comprimento &&
      novaY + alturaPeca + espacamento <= chapa.material.altura &&
      novaX >= espacamento &&
      novaY >= espacamento;

    if (!dentroDosLimites) {
      alert('A peça não cabe nesta posição! Verifique os limites da chapa.');
      setArrastandoPeca(null);
      return;
    }

    // Verificar colisão com outras peças (respeitando 4mm de espaçamento)
    const temColisao = chapa.pecas.some(p => {
      if (p.id === arrastandoPeca.id) return false;
      
      const larguraOutra = p.rotacao === 90 ? p.altura : p.comprimento;
      const alturaOutra = p.rotacao === 90 ? p.comprimento : p.altura;
      
      // Calcular distâncias entre centros
      const centroNovaX = novaX + larguraPeca / 2;
      const centroNovaY = novaY + alturaPeca / 2;
      const centroPecaX = p.posX + larguraOutra / 2;
      const centroPecaY = p.posY + alturaOutra / 2;
      
      const distanciaX = Math.abs(centroNovaX - centroPecaX);
      const distanciaY = Math.abs(centroNovaY - centroPecaY);
      
      // Distância mínima necessária (metade de cada peça + espaçamento de 4mm)
      const distanciaMinX = (larguraPeca + larguraOutra) / 2 + espacamento;
      const distanciaMinY = (alturaPeca + alturaOutra) / 2 + espacamento;
      
      // Há colisão se ambas as distâncias forem menores que o mínimo
      return distanciaX < distanciaMinX && distanciaY < distanciaMinY;
    });

    if (temColisao) {
      alert('Não é possível posicionar a peça aqui! Ela precisa estar a pelo menos 4mm de distância das outras peças.');
      setArrastandoPeca(null);
      return;
    }

    // Posição válida - mover a peça
    onMoverPecaNaChapa(arrastandoPeca.id, chapa.id, novaX, novaY);
    setArrastandoPeca(null);
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">Chapa #{numero}</h3>
          <p className="text-sm text-gray-600">{chapa.material.nome} - {chapa.pecas.length} peças</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm">Zoom:</label>
          <input
            type="range"
            min="0.05"
            max="0.3"
            step="0.01"
            value={escala}
            onChange={(e) => setEscala(parseFloat(e.target.value))}
            className="w-32"
          />
        </div>
      </div>
      <div className="overflow-auto bg-white border border-gray-300 rounded">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="cursor-move"
        />
      </div>
      <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
        <div>
          <p className="text-xs text-gray-600">
            🖱️ Arraste peças livremente. Magnetismo ativo (20mm): alinha com outras peças e bordas.
          </p>
          <p className="text-xs text-gray-500 mt-1">
            💡 Dica: O magnetismo facilita o alinhamento, mas você pode posicionar livremente em qualquer lugar!
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {pecaSelecionada && (
            <>
              <button
                onClick={() => {
                  onGirarPeca(pecaSelecionada, chapa.id);
                }}
                className="flex items-center gap-1 bg-purple-600 text-white px-3 py-1 rounded text-sm hover:bg-purple-700"
              >
                <span className="rotate-90 inline-block">↻</span>
                Girar Peça (90°)
              </button>
              
              {/* Botão para mover para outra chapa */}
              {todasChapas && todasChapas.length > 1 && todasChapas.filter(c => c.materialId === chapa.materialId && c.id !== chapa.id).length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setChapaDestinoSelecionada(chapaDestinoSelecionada ? null : 'abrir')}
                    className="flex items-center gap-1 bg-orange-600 text-white px-3 py-1 rounded text-sm hover:bg-orange-700"
                  >
                    <Move size={14} />
                    Mover para Outra Chapa
                  </button>
                  
                  {chapaDestinoSelecionada === 'abrir' && (
                    <div className="absolute bottom-full mb-2 right-0 bg-white border border-gray-300 rounded shadow-lg p-2 z-10 min-w-[200px]">
                      <p className="text-xs font-semibold mb-2 text-gray-700">Selecione a chapa de destino:</p>
                      <p className="text-xs text-blue-600 mb-2">✨ O sistema encontrará automaticamente a melhor posição disponível</p>
                      {todasChapas
                        .filter(c => c.materialId === chapa.materialId && c.id !== chapa.id)
                        .map((chapaDestino, idx) => (
                          <button
                            key={chapaDestino.id}
                            onClick={() => {
                              const pecaAtual = chapa.pecas.find(p => p.id === pecaSelecionada);
                              if (pecaAtual) {
                                // Sistema encontra automaticamente a melhor posição
                                onMoverPeca(pecaSelecionada, chapaDestino.id);
                                setPecaSelecionada(null);
                                setChapaDestinoSelecionada(null);
                              }
                            }}
                            className="w-full text-left px-2 py-1 text-sm hover:bg-blue-50 rounded"
                          >
                            Chapa #{todasChapas.findIndex(c => c.id === chapaDestino.id) + 1} - {chapaDestino.material.nome}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SistemaOrcamentoMarmore;
