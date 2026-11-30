package com.mariarevendedora.service;

import com.mariarevendedora.domain.entity.BrandGroup;
import com.mariarevendedora.dto.admin.BrandGroupRequest;
import com.mariarevendedora.dto.admin.BrandGroupResponse;
import com.mariarevendedora.exception.BusinessException;
import com.mariarevendedora.repository.BrandGroupRepository;
import com.mariarevendedora.repository.BrandOrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class BrandGroupService {

    private final BrandGroupRepository brandGroupRepository;
    private final BrandOrderRepository brandOrderRepository;

    public BrandGroupService(BrandGroupRepository brandGroupRepository, BrandOrderRepository brandOrderRepository) {
        this.brandGroupRepository = brandGroupRepository;
        this.brandOrderRepository = brandOrderRepository;
    }

    @Transactional(readOnly = true)
    public List<BrandGroupResponse> findAll(boolean activeOnly) {
        List<BrandGroup> brands = activeOnly
                ? brandGroupRepository.findByActiveTrueOrderByNameAsc()
                : brandGroupRepository.findAllByOrderByNameAsc();
        return brands.stream().map(this::toDto).toList();
    }

    @Transactional
    public BrandGroupResponse create(BrandGroupRequest request) {
        String name = request.name().trim();
        if (brandGroupRepository.existsByNameIgnoreCase(name)) {
            throw new BusinessException("Já existe uma marca cadastrada com este nome", HttpStatus.CONFLICT);
        }

        BrandGroup brand = new BrandGroup();
        brand.setName(name);
        brand.setCode(generateUniqueCode(name));
        brand.setActive(request.active() == null || request.active());

        return toDto(brandGroupRepository.save(brand));
    }

    @Transactional
    public BrandGroupResponse update(Long id, BrandGroupRequest request) {
        BrandGroup brand = brandGroupRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Marca não encontrada", HttpStatus.NOT_FOUND));

        String name = request.name().trim();
        if (brandGroupRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new BusinessException("Já existe outra marca cadastrada com este nome", HttpStatus.CONFLICT);
        }

        brand.setName(name);
        if (request.active() != null) {
            brand.setActive(request.active());
        }

        return toDto(brandGroupRepository.save(brand));
    }

    @Transactional
    public void delete(Long id) {
        BrandGroup brand = brandGroupRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Marca não encontrada", HttpStatus.NOT_FOUND));

        if (brandOrderRepository.existsByBrandGroupId(id)) {
            throw new BusinessException("Não é possível excluir uma marca que possui pedidos vinculados. Desative-a em vez de excluir.");
        }
        brandGroupRepository.delete(brand);
    }

    private String generateUniqueCode(String name) {
        String normalized = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_")
                .replaceAll("^_+|_+$", "");
        if (normalized.isEmpty()) {
            normalized = "MARCA";
        }
        if (normalized.length() > 50) {
            normalized = normalized.substring(0, 50);
        }
        String candidate = normalized;
        int suffix = 2;
        while (brandGroupRepository.existsByCode(candidate)) {
            candidate = normalized + "_" + suffix++;
        }
        return candidate;
    }

    private BrandGroupResponse toDto(BrandGroup brand) {
        return new BrandGroupResponse(brand.getId(), brand.getCode(), brand.getName(), brand.isActive());
    }
}
